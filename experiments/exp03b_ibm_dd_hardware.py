r"""
LOGOS Quantum Labs - Experiment 3b: Periodic XY4 vs Fibonacci-timed Dynamical Decoupling on IBM Quantum Hardware
LOGOS Quantum Labs, a division of Cinder & Crown LLC - Station 3 (Phoenix rig)

Hardware test of Experiment 3 (local QuTiP simulation: exp03_dd_xy4_vs_fibonacci.py)
on real superconducting hardware (ibm_kingston, single qubit, interleaved SamplerV2 job).

Sequences compared at matched total evolution duration AND matched pulse counts:
  - FID         (0 pulses  - free induction decay baseline)
  - Hahn        (1 pulse   - X at t/2)
  - XY4         (4 pulses  - periodic symmetric X-Y-X-Y)
  - Fibonacci   (4 pulses  - Fibonacci word ABAAB, X-Y-X-Y)
  - XY4x3       (12 pulses - 3 cycles of periodic XY4, X-Y-X-Y x3)
  - Fib12       (12 pulses - Fibonacci word ABAABABAABAAB, X-Y-X-Y x3)

Credentials: loaded from IBM_QUANTUM_TOKEN (and optional IBM_QUANTUM_INSTANCE) environment
variables when running verify/submit/collect. No tokens are stored or printed.

Usage:
  python exp03b_ibm_dd_hardware.py verify [--qubit 91] [--backend ibm_kingston]
  python exp03b_ibm_dd_hardware.py submit [--qubit 91] [--shots 1536] [--backend ibm_kingston]
  python exp03b_ibm_dd_hardware.py collect [--wait 600]
"""
import argparse
import datetime
import json
import os
import sys
import time
import numpy as np
from scipy.optimize import curve_fit

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
RESULTS = os.path.join(ROOT, "results")
OUTPUTS = os.path.join(ROOT, "outputs")
os.makedirs(RESULTS, exist_ok=True)
os.makedirs(OUTPUTS, exist_ok=True)

def make_service():
    from qiskit_ibm_runtime import QiskitRuntimeService
    token = os.environ.get("IBM_QUANTUM_TOKEN", "").strip()
    instance = os.environ.get("IBM_QUANTUM_INSTANCE", "").strip() or None
    if token:
        return QiskitRuntimeService(channel="ibm_quantum_platform", token=token, instance=instance)
    return QiskitRuntimeService()

from qiskit import QuantumCircuit, transpile
from qiskit.quantum_info import Statevector, Operator

JOB_FILE = os.path.join(RESULTS, "exp03b_ibm_dd_job.json")
RESULT_FILE = os.path.join(RESULTS, "exp03b_ibm_dd_hardware.json")
EXP03_SIM_FILE = os.path.join(RESULTS, "exp03_dd_xy4_vs_fibonacci.json")

# Exact pulse timing fractions matching Experiment 3 (exp03_dd_xy4_vs_fibonacci.py)
SEQUENCES = {
    "FID": {
        "label": "Free Induction Decay (0 pulses)",
        "n_pulses": 0,
        "pulse_fracs": [],
        "axes": "",
    },
    "Hahn": {
        "label": "Hahn Spin Echo (1 pulse)",
        "n_pulses": 1,
        "pulse_fracs": [0.5],
        "axes": "X",
    },
    "XY4": {
        "label": "Periodic XY4 (4 pulses)",
        "n_pulses": 4,
        "pulse_fracs": [0.125, 0.375, 0.625, 0.875],
        "axes": "XYXY",
    },
    "Fibonacci": {
        "label": "Fibonacci-4 ABAAB (4 pulses)",
        "n_pulses": 4,
        "pulse_fracs": [0.236068, 0.381966, 0.618034, 0.854102],
        "axes": "XYXY",
    },
    "XY4x3": {
        "label": "Periodic XY4 x3 (12 pulses)",
        "n_pulses": 12,
        "pulse_fracs": [
            0.041667, 0.125, 0.208333, 0.291667, 0.375, 0.458333,
            0.541667, 0.625, 0.708333, 0.791667, 0.875, 0.958333,
        ],
        "axes": "XYXYXYXYXYXY",
    },
    "Fib12": {
        "label": "Fibonacci-12 ABAABABAABAAB (12 pulses)",
        "n_pulses": 12,
        "pulse_fracs": [
            0.090170, 0.145898, 0.236068, 0.326238, 0.381966, 0.472136,
            0.527864, 0.618034, 0.708204, 0.763932, 0.854102, 0.944272,
        ],
        "axes": "XYXYXYXYXYXY",
    },
}

SEQ_ORDER = ["FID", "Hahn", "XY4", "Fibonacci", "XY4x3", "Fib12"]
DELAYS_US = [0.0, 15.0, 40.0, 80.0, 150.0, 260.0, 400.0]


def now_iso():
    return datetime.datetime.now().isoformat(timespec="seconds")


def save_json(path, obj):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, indent=2, default=str)


def add_native_h(qc, q=0):
    """Native Hadamard up to global phase: RZ(pi/2) SX RZ(pi/2)."""
    qc.rz(np.pi / 2, q)
    qc.sx(q)
    qc.rz(np.pi / 2, q)


def add_native_pulse(qc, axis, q=0):
    """Native single-qubit pi pulse on X or Y using only native rz + x."""
    if axis == "X":
        qc.x(q)
    elif axis == "Y":
        # RZ(+pi/2) @ X @ RZ(-pi/2) = Y (circuit order: rz(-pi/2), x, rz(+pi/2))
        qc.rz(-np.pi / 2, q)
        qc.x(q)
        qc.rz(np.pi / 2, q)
    else:
        raise ValueError(f"Unknown pulse axis: {axis}")


def compute_interval_delays_dt(t_us, pulse_fracs, dt_s, x_dur_dt, min_length=2, granularity=1):
    """Compute exact integer dt delays for N+1 inter-pulse intervals such that
    sum(delays_dt) + N * x_dur_dt == T_total_dt."""
    n = len(pulse_fracs)
    if t_us <= 0.0:
        return [], 0
    t_total_dt = int(round((t_us * 1e-6) / dt_s))
    # Ensure exact multiple of granularity
    t_total_dt = (t_total_dt // granularity) * granularity
    budget_dt = t_total_dt - n * x_dur_dt
    if budget_dt < (n + 1) * min_length:
        raise ValueError(f"Total duration {t_us} us too short for {n} pulses (budget {budget_dt} dt)")

    edges = [0.0] + list(pulse_fracs) + [1.0]
    weights = [edges[i + 1] - edges[i] for i in range(n + 1)]
    raw = [w * budget_dt for w in weights]
    delays = [max(min_length, int(round(x / granularity)) * granularity) for x in raw]

    # Adjust largest interval so sum matches budget_dt exactly
    diff = budget_dt - sum(delays)
    if diff != 0:
        idx = int(np.argmax(delays))
        delays[idx] += diff
        if delays[idx] < min_length:
            raise ValueError(f"Delay adjustment underflowed min_length: {delays}")

    assert sum(delays) + n * x_dur_dt == t_total_dt
    return delays, t_total_dt


def build_dd_circuit(seq_name, t_us, dt_s, x_dur_dt, min_length=2, granularity=1, include_measure=True):
    spec = SEQUENCES[seq_name]
    n = spec["n_pulses"]
    qc = QuantumCircuit(1, 1 if include_measure else 0, name=f"dd_{seq_name}_{int(round(t_us))}us")

    # Prepare |+>
    add_native_h(qc, 0)
    qc.barrier(0)

    delays_dt, t_total_dt = compute_interval_delays_dt(
        t_us, spec["pulse_fracs"], dt_s, x_dur_dt, min_length=min_length, granularity=granularity
    )

    if t_us <= 0.0:
        # Zero-delay SPAM + pulse error calibration point (barriers prevent pulse cancellation)
        for ax in spec["axes"]:
            add_native_pulse(qc, ax, 0)
            qc.barrier(0)
    else:
        for i, ax in enumerate(spec["axes"]):
            qc.delay(delays_dt[i], 0, unit="dt")
            qc.barrier(0)
            add_native_pulse(qc, ax, 0)
            qc.barrier(0)
        qc.delay(delays_dt[-1], 0, unit="dt")
        qc.barrier(0)

    # Rotate |+> back to |0>
    add_native_h(qc, 0)
    if include_measure:
        qc.measure(0, 0)

    meta = {
        "sequence": seq_name,
        "t_us_target": float(t_us),
        "t_total_dt": int(t_total_dt),
        "t_us_actual": float(t_total_dt * dt_s * 1e6),
        "n_pulses": n,
        "delays_dt": delays_dt,
    }
    return qc, meta


def build_interleaved_circuits(dt_s, x_dur_dt, min_length=2, granularity=1, include_measure=True):
    """Interleave sequences within each delay point so slow drift affects all sequences equally."""
    circuits, metas = [], []
    for t_us in DELAYS_US:
        for seq_name in SEQ_ORDER:
            qc, meta = build_dd_circuit(
                seq_name, t_us, dt_s, x_dur_dt,
                min_length=min_length, granularity=granularity,
                include_measure=include_measure,
            )
            circuits.append(qc)
            metas.append(meta)
    return circuits, metas


def get_backend_timing(backend, qubit):
    t = backend.target
    cfg = backend.configuration()
    tc = getattr(cfg, "timing_constraints", {}) or {}
    dt_s = float(t.dt)
    x_dur_s = float(t["x"][(qubit,)].duration)
    sx_dur_s = float(t["sx"][(qubit,)].duration)
    x_dur_dt = int(round(x_dur_s / dt_s))
    sx_dur_dt = int(round(sx_dur_s / dt_s))
    props = backend.properties()
    calib = {
        "backend": backend.name,
        "qubit": int(qubit),
        "timestamp": now_iso(),
        "dt_ns": float(dt_s * 1e9),
        "x_dur_ns": float(x_dur_s * 1e9),
        "x_dur_dt": x_dur_dt,
        "sx_dur_ns": float(sx_dur_s * 1e9),
        "sx_dur_dt": sx_dur_dt,
        "timing_constraints": dict(tc),
        "T1_us": float(props.t1(qubit) * 1e6),
        "T2_us": float(props.t2(qubit) * 1e6),
        "readout_error": float(t["measure"][(qubit,)].error),
        "sx_error": float(t["sx"][(qubit,)].error),
        "x_error": float(t["x"][(qubit,)].error),
        "frequency_ghz": None,
        "operational": bool(backend.status().operational),
        "pending_jobs": int(backend.status().pending_jobs),
    }
    return calib


def verify_all(backend, qubit):
    calib = get_backend_timing(backend, qubit)
    dt_s = calib["dt_ns"] * 1e-9
    x_dur_dt = calib["x_dur_dt"]
    tc = calib["timing_constraints"]
    min_len = int(tc.get("min_length", 2))
    gran = int(tc.get("granularity", 1))

    # 1. Verify native Y gate operator
    qc_y = QuantumCircuit(1)
    add_native_pulse(qc_y, "Y", 0)
    op_y = Operator(qc_y).data
    target_y = np.array([[0, -1j], [1j, 0]], dtype=complex)
    y_fid = float(abs(np.trace(op_y.conj().T @ target_y)) / 2.0)
    assert abs(y_fid - 1.0) < 1e-12, f"Native Y fidelity failed: {y_fid}"

    # 2. Verify noiseless Statevector P(0) == 1.0 for every sequence at t=0 (and t>0 without delays)
    for seq_name in SEQ_ORDER:
        qc_sv, _ = build_dd_circuit(seq_name, 0.0, dt_s, x_dur_dt, min_len, gran, include_measure=False)
        sv = Statevector(qc_sv)
        p0 = float(abs(sv.data[0]) ** 2)
        assert abs(p0 - 1.0) < 1e-12, f"Statevector P(0) failed for {seq_name}: {p0}"

    # 3. Build interleaved circuits and transpile with optimization_level=0 pinned to qubit
    circuits, metas = build_interleaved_circuits(dt_s, x_dur_dt, min_len, gran, include_measure=True)
    isa_circuits = transpile(
        circuits,
        backend=backend,
        initial_layout=[qubit],
        optimization_level=0,
    )

    # 4. Assert transpiler preserved EVERY x pulse, EVERY delay, and exact physical qubit
    for isa, meta in zip(isa_circuits, metas):
        ops = isa.count_ops()
        x_count = int(ops.get("x", 0))
        sx_count = int(ops.get("sx", 0))
        delay_count = int(ops.get("delay", 0))
        assert x_count == meta["n_pulses"], f"{isa.name}: expected {meta['n_pulses']} x, got {x_count}"
        assert sx_count == 2, f"{isa.name}: expected 2 sx (prep+unprep), got {sx_count}"

        # Check physical qubit indices & sum of delays
        delay_sum = 0
        used_qubits = set()
        for inst in isa.data:
            for qarg in inst.qubits:
                used_qubits.add(isa.find_bit(qarg).index)
            if inst.operation.name == "delay":
                assert inst.operation.unit == "dt", f"{isa.name}: unexpected delay unit {inst.operation.unit}"
                delay_sum += int(inst.operation.duration)

        assert used_qubits == {qubit}, f"{isa.name}: used qubits {used_qubits} != {{{qubit}}}"
        if meta["t_us_target"] <= 0.0:
            assert delay_count == 0 and delay_sum == 0
        else:
            assert delay_count == meta["n_pulses"] + 1, f"{isa.name}: delay count {delay_count} != {meta['n_pulses']+1}"
            assert delay_sum + x_count * x_dur_dt == meta["t_total_dt"], (
                f"{isa.name}: delay_sum({delay_sum}) + pulses({x_count*x_dur_dt}) != {meta['t_total_dt']}"
            )

    return calib, isa_circuits, metas


def fit_coherence_curves(seq_data):
    """Fit stretched exponential C(t) = A * exp(-(t / T2_eff)^p) and simple exponential
    C(t) = A * exp(-t / T2_exp) to coherence C(t) = 2*P(0) - 1, plus AUC survival."""
    fits = {}
    for seq_name, pts in seq_data.items():
        t = np.array([p["t_us"] for p in pts], dtype=float)
        p0 = np.array([p["P0"] for p in pts], dtype=float)
        sig_p0 = np.array([max(p["sigma_P0"], 1e-4) for p in pts], dtype=float)
        coh = 2.0 * p0 - 1.0
        sig_coh = 2.0 * sig_p0

        # Trapezoidal AUC of P(0) and C(t) over [0, max(t)]
        auc_p0 = float(np.trapezoid(p0, t) / (t[-1] - t[0]))
        auc_coh = float(np.trapezoid(np.clip(coh, -1.0, 1.0), t) / (t[-1] - t[0]))

        # Simple exponential fit: C(t) = A * exp(-t / T2)
        exp_fit = {"ok": False}
        try:
            popt, pcov = curve_fit(
                lambda x, A, T2: A * np.exp(-x / T2),
                t, coh,
                p0=[float(max(coh[0], 0.5)), 150.0],
                sigma=sig_coh,
                absolute_sigma=True,
                bounds=([0.1, 1.0], [1.1, 5000.0]),
                maxfev=10000,
            )
            perr = np.sqrt(np.diag(pcov))
            pred = popt[0] * np.exp(-t / popt[1])
            ss_res = float(np.sum((coh - pred) ** 2))
            ss_tot = float(np.sum((coh - np.mean(coh)) ** 2))
            r2 = 1.0 - ss_res / ss_tot if ss_tot > 0 else 0.0
            exp_fit = {
                "ok": True,
                "A": float(popt[0]),
                "A_err": float(perr[0]),
                "T2_eff_us": float(popt[1]),
                "T2_eff_err_us": float(perr[1]),
                "R2": float(r2),
            }
        except Exception as e:
            exp_fit = {"ok": False, "error": str(e)}

        # Stretched exponential fit: C(t) = A * exp(-(t / T2)^beta)
        str_fit = {"ok": False}
        try:
            popt, pcov = curve_fit(
                lambda x, A, T2, beta: A * np.exp(-np.power(np.maximum(x, 0.0) / T2, beta)),
                t, coh,
                p0=[float(max(coh[0], 0.5)), max(exp_fit.get("T2_eff_us", 150.0), 10.0), 1.5],
                sigma=sig_coh,
                absolute_sigma=True,
                bounds=([0.1, 1.0, 0.3], [1.1, 5000.0, 4.0]),
                maxfev=20000,
            )
            perr = np.sqrt(np.diag(pcov))
            pred = popt[0] * np.exp(-np.power(np.maximum(t, 0.0) / popt[1], popt[2]))
            ss_res = float(np.sum((coh - pred) ** 2))
            ss_tot = float(np.sum((coh - np.mean(coh)) ** 2))
            r2 = 1.0 - ss_res / ss_tot if ss_tot > 0 else 0.0
            str_fit = {
                "ok": True,
                "A": float(popt[0]),
                "A_err": float(perr[0]),
                "T2_eff_us": float(popt[1]),
                "T2_eff_err_us": float(perr[1]),
                "beta": float(popt[2]),
                "beta_err": float(perr[2]),
                "R2": float(r2),
            }
        except Exception as e:
            str_fit = {"ok": False, "error": str(e)}

        # Find C(150 us) and P0(150 us) directly
        p150 = [p for p in pts if abs(p["t_us"] - 150.0) < 1.0]
        c150 = float(2.0 * p150[0]["P0"] - 1.0) if p150 else None
        p0_150 = float(p150[0]["P0"]) if p150 else None
        sig_c150 = float(2.0 * p150[0]["sigma_P0"]) if p150 else None

        fits[seq_name] = {
            "n_pulses": SEQUENCES[seq_name]["n_pulses"],
            "P0_0us": float(p0[0]),
            "P0_150us": p0_150,
            "C_150us": c150,
            "C_150us_err": sig_c150,
            "mean_P0_auc": auc_p0,
            "mean_C_auc": auc_coh,
            "exp_fit": exp_fit,
            "stretched_fit": str_fit,
        }
    return fits


def cmd_verify(args):
    svc = make_service()
    backend = svc.backend(args.backend)
    calib, isa_circuits, metas = verify_all(backend, args.qubit)
    print(f"VERIFY OK: {len(isa_circuits)} interleaved circuits verified on {backend.name} qubit {args.qubit}")
    print(f"Calibration: T1={calib['T1_us']:.1f} us, T2={calib['T2_us']:.1f} us, RO={calib['readout_error']*100:.3f}%, X={calib['x_error']*100:.4f}%, dt={calib['dt_ns']} ns")
    print(f"Pending jobs: {calib['pending_jobs']}, Operational: {calib['operational']}")
    # Show sample circuit op counts at t=150 us
    for isa, meta in zip(isa_circuits, metas):
        if abs(meta["t_us_target"] - 150.0) < 1e-6:
            print(f"  {isa.name:18s} | ops={dict(isa.count_ops())} | t_actual={meta['t_us_actual']:.3f} us")


def cmd_submit(args):
    from qiskit_ibm_runtime import SamplerV2 as Sampler

    svc = make_service()
    usage_before = svc.usage()
    backend = svc.backend(args.backend)
    calib, isa_circuits, metas = verify_all(backend, args.qubit)

    sampler = Sampler(mode=backend)
    # Explicitly disable runtime auto-DD so our exact pulse sequences are the ONLY decoupling applied
    try:
        sampler.options.dynamical_decoupling.enable = False
    except Exception:
        pass

    job = sampler.run(isa_circuits, shots=args.shots)
    job_id = job.job_id()
    rec = {
        "experiment": "LOGOS Quantum Labs Experiment 3b - XY4 vs Fibonacci DD on IBM Quantum hardware",
        "job_id": job_id,
        "backend": backend.name,
        "qubit": int(args.qubit),
        "shots": int(args.shots),
        "num_circuits": len(isa_circuits),
        "submitted_at": now_iso(),
        "usage_before": usage_before,
        "calibration": calib,
        "delays_us": DELAYS_US,
        "seq_order": SEQ_ORDER,
        "metas": metas,
    }
    save_json(JOB_FILE, rec)
    print(f"SUBMITTED JOB_ID={job_id} ({len(isa_circuits)} circuits x {args.shots} shots) on {backend.name} q{args.qubit}")
    print(f"Usage before: {usage_before.get('usage_remaining_ru')} / {usage_before.get('usage_limit_ru')} RUs remaining")


def cmd_collect(args):
    svc = make_service()
    with open(JOB_FILE, "r", encoding="utf-8") as f:
        rec = json.load(f)

    job_id = rec["job_id"]
    job = svc.job(job_id)
    t0 = time.time()
    while True:
        status = str(job.status())
        print(f"[{int(time.time()-t0):3d}s] job {job_id} status: {status}", flush=True)
        if status.upper() in ("DONE", "ERROR", "CANCELLED", "CANCELED"):
            break
        if time.time() - t0 > args.wait:
            print("Timed out waiting; re-run collect later.")
            return
        time.sleep(5)

    if str(job.status()).upper() != "DONE":
        print("Job did not succeed:", job.error_message())
        sys.exit(1)

    result = job.result()
    usage_after = svc.usage()

    # Extract metrics/usage from job if available
    job_metrics = {}
    try:
        job_metrics = job.metrics()
    except Exception:
        pass

    seq_data = {s: [] for s in rec["seq_order"]}
    raw_circuits = []
    for idx, meta in enumerate(rec["metas"]):
        pub_res = result[idx]
        # Classical register is 'c'
        creg_name = list(pub_res.data.keys())[0]
        counts = getattr(pub_res.data, creg_name).get_counts()
        c0 = int(counts.get("0", 0))
        c1 = int(counts.get("1", 0))
        n_tot = c0 + c1
        p0 = c0 / n_tot if n_tot > 0 else 0.0
        sig_p0 = float(np.sqrt(max(p0 * (1.0 - p0), 1e-9) / n_tot)) if n_tot > 0 else 0.0
        coh = 2.0 * p0 - 1.0
        pt = {
            "t_us": meta["t_us_actual"],
            "t_us_target": meta["t_us_target"],
            "n_pulses": meta["n_pulses"],
            "counts": {"0": c0, "1": c1},
            "shots": n_tot,
            "P0": float(p0),
            "sigma_P0": sig_p0,
            "coherence": float(coh),
            "sigma_coherence": float(2.0 * sig_p0),
        }
        seq_data[meta["sequence"]].append(pt)
        raw_circuits.append({"index": idx, **meta, **pt})

    fits = fit_coherence_curves(seq_data)

    # Load Exp 3 local simulation comparison if present
    exp03_sim = {}
    if os.path.isfile(EXP03_SIM_FILE):
        with open(EXP03_SIM_FILE, "r", encoding="utf-8") as f:
            e3 = json.load(f)
        exp03_sim = e3.get("comparison", {})

    out = {
        "experiment": rec["experiment"],
        "job_id": job_id,
        "backend": rec["backend"],
        "qubit": rec["qubit"],
        "shots_per_circuit": rec["shots"],
        "num_circuits": rec["num_circuits"],
        "submitted_at": rec["submitted_at"],
        "collected_at": now_iso(),
        "status": "DONE",
        "calibration": rec["calibration"],
        "usage_before": rec["usage_before"],
        "usage_after": usage_after,
        "job_metrics": job_metrics,
        "sequences": SEQUENCES,
        "delays_us": rec["delays_us"],
        "results_by_sequence": seq_data,
        "fits": fits,
        "exp03_simulation_reference": exp03_sim,
        "raw_circuits": raw_circuits,
    }
    save_json(RESULT_FILE, out)
    print(f"\nSAVED {RESULT_FILE}")
    print(f"Usage after: {usage_after.get('usage_remaining_ru')} / {usage_after.get('usage_limit_ru')} RUs remaining")
    print("\n=== SUMMARY (Hardware Qubit %d on %s) ===" % (rec["qubit"], rec["backend"]))
    for s in rec["seq_order"]:
        f = fits[s]
        ef = f["exp_fit"]
        sf = f["stretched_fit"]
        t2_e = f"{ef['T2_eff_us']:.1f}+/-{ef['T2_eff_err_us']:.1f} (R2={ef['R2']:.3f})" if ef.get("ok") else "fail"
        t2_s = f"{sf['T2_eff_us']:.1f}+/-{sf['T2_eff_err_us']:.1f} b={sf['beta']:.2f} (R2={sf['R2']:.3f})" if sf.get("ok") else "fail"
        print(f"  {s:10s} ({f['n_pulses']:2d}p) | P0(0)={f['P0_0us']:.3f} | P0(150)={f['P0_150us']:.3f} | C(150)={f['C_150us']:.3f} | AUC_P0={f['mean_P0_auc']:.3f} | exp T2={t2_e} | str T2={t2_s}")


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    for name in ("verify", "submit"):
        p = sub.add_parser(name)
        p.add_argument("--backend", default="ibm_kingston")
        p.add_argument("--qubit", type=int, default=91)
        if name == "submit":
            p.add_argument("--shots", type=int, default=1536)
    pc = sub.add_parser("collect")
    pc.add_argument("--wait", type=int, default=600)
    args = ap.parse_args()
    if args.cmd == "verify":
        cmd_verify(args)
    elif args.cmd == "submit":
        cmd_submit(args)
    elif args.cmd == "collect":
        cmd_collect(args)


if __name__ == "__main__":
    main()
