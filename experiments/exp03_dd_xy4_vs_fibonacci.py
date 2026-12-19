r"""
LOGOS Quantum Labs - Experiment 3: Dynamical decoupling benchmark (XY4 vs Fibonacci-timed DD)
================================================================================
100% local simulation ($0, no IBM Quantum usage). QuTiP 5 / NumPy / SciPy / Matplotlib.

Physics model
-------------
Single qubit (modelled on ibm_kingston qubit 91: T1 ~ 300 us, T2 ~ 138 us), rotating frame:
    H(t) = (1/2) * b(t) * sigma_z          (pure dephasing by classical frequency noise b(t))
plus Markovian energy relaxation (amplitude damping) at rate 1/T1, T1 = 300 us.

Noise b(t): 1/f-like. Sum of N_OU = 12 Ornstein-Uhlenbeck fluctuators with correlation times
log-spaced from 20 us to 20 ms (equal variance each -> S(f) ~ 1/f over ~8 Hz .. 8 kHz), plus a
fast OU component (tau = 0.3 us, quasi-white dephasing floor that echoes cannot remove), plus a
quasi-static Gaussian offset (shot-to-shot / very slow drift). The noise is Gaussian, so the
ensemble average is the exact qubit response to a classical Gaussian field (no filter-function
approximation). Each realization has fresh fluctuators.

Propagation: exact density-matrix update per time step for piecewise-constant noise:
    rho_01 *= exp(-i b dt) exp(-dt / (2 T1));  rho_11 *= exp(-dt / T1);  rho_00 = 1 - rho_11.
Pulses are instantaneous rotations by angle pi*(1+eps) about X or Y (eps = flip-angle error).

Protocols (qubit starts in |+>, stored for total time t, 0..150 us)
  FID        : no pulses.
  Hahn       : one X pulse at t/2.
  XY4        : [X, Y, X, Y], symmetric timing tau/2 - P - tau - P - tau - P - tau - P - tau/2.
  XY4x3      : three XY4 cycles (12 pulses), same symmetric-interval rule (equal-pulse-count partner).
  Fibonacci  : Fibonacci word S_5 = ABAABABA (rule A->AB, B->A), 8 letters = 8 free-evolution
               intervals. Letter A interval = phi = (1+sqrt 5)/2 times letter B interval; scaled so
               the intervals sum to t. Pulses on the 7 internal boundaries, axes alternating
               X, Y, X, Y, ... (XYXYXYX).
  FibXY8     : robust variant, word S_6 = ABAABABAABAAB (13 intervals) -> 12 alternating pulses.

Metric: coherence C(t) = length of the ensemble-averaged Bloch vector (frame-independent).
For these sequences the ideal final state is equatorial, so C = sqrt(<X>^2 + <Y>^2).
T2_eff: first time C falls to 1/e (linear interpolation).
"""
import json, os, sys, time, platform
import numpy as np
import scipy
import qutip
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT_JSON = os.path.join(ROOT, "results", "exp03_dd_xy4_vs_fibonacci.json")
OUT_PNG = os.path.join(ROOT, "outputs", "exp03_dd_xy4_vs_fibonacci.png")

T1 = 300.0
T2_TARGET = 138.0
T_MAX = 150.0
DT = 0.05
N_REAL = 600
SEED = 20261219
PHI = (1 + np.sqrt(5)) / 2

N_OU = 12
TAU_OU = np.logspace(np.log10(20.0), np.log10(20000.0), N_OU)
TAU_FAST = 0.3
W_OU, W_FAST, W_QS = 1.0, 0.35, 0.6
EPS_LIST = [0.0, 0.01, 0.02]

SX = np.array([[0, 1], [1, 0]], dtype=complex)
SY = np.array([[0, -1j], [1j, 0]], dtype=complex)

def fib_word(n):
    s = "A"
    for _ in range(n - 1):
        s = "".join("AB" if c == "A" else "A" for c in s)
    return s

def seq_fib(word, t):
    w = np.array([PHI if c == "A" else 1.0 for c in word])
    edges = np.concatenate([[0.0], np.cumsum(w)]) / w.sum() * t
    pulses = [(float(tp), "X" if k % 2 == 0 else "Y") for k, tp in enumerate(edges[1:-1])]
    return pulses, edges

def seq_symmetric(n, t, axes):
    if n == 0:
        return []
    tau = t / n
    return [(float(tau / 2 + k * tau), axes[k % len(axes)]) for k in range(n)]

PROTOCOLS = {
    "FID":       dict(label="Free induction decay (no pulses)", n=0, build=lambda t: []),
    "Hahn":      dict(label="Hahn spin echo (1 X pulse at t/2)", n=1, build=lambda t: seq_symmetric(1, t, "X")),
    "XY4":       dict(label="Periodic XY4 (4 pulses, symmetric)", n=4, build=lambda t: seq_symmetric(4, t, "XY")),
    "Fibonacci": dict(label="Fibonacci-timed DD, word ABAABABA (7 pulses)", n=7, build=lambda t: seq_fib(fib_word(5), t)[0]),
    "FibXY8":    dict(label="Fibonacci-timed DD, word ABAABABAABAAB (12 pulses)", n=12, build=lambda t: seq_fib(fib_word(6), t)[0]),
    "XY4x3":     dict(label="XY4 x 3 cycles (12 pulses, symmetric)", n=12, build=lambda t: seq_symmetric(12, t, "XY")),
}
ORDER = ["FID", "Hahn", "XY4", "Fibonacci", "FibXY8", "XY4x3"]

def ou_component(rng, n_real, n_steps, dt, tau):
    a = np.exp(-dt / tau)
    s = np.sqrt(1 - a * a)
    x = np.empty((n_real, n_steps + 1))
    x[:, 0] = rng.standard_normal(n_real)
    xi = rng.standard_normal((n_real, n_steps))
    for k in range(n_steps):
        x[:, k + 1] = a * x[:, k] + s * xi[:, k]
    return x

def make_noise(rng, n_real, n_steps, dt):
    slow = np.zeros((n_real, n_steps + 1))
    for tau in TAU_OU:
        slow += ou_component(rng, n_real, n_steps, dt, tau)
    slow /= np.sqrt(N_OU)
    fast = ou_component(rng, n_real, n_steps, dt, TAU_FAST)
    qs = rng.standard_normal((n_real, 1)) * np.ones((1, n_steps + 1))
    return W_OU * slow + W_FAST * fast + W_QS * qs

def rot(axis, theta):
    P = SX if axis == "X" else SY
    c, s = np.cos(theta / 2), -1j * np.sin(theta / 2)
    return c * np.eye(2) + s * P

def bloch_avg(r01, r11):
    m01 = r01.mean()
    x = 2 * m01.real
    y = -2 * m01.imag
    z = 1 - 2 * r11.mean()
    return np.array([x, y, z])

def run_protocol(name, times, beta, dt, eps):
    """Coherence vs total storage time. beta: (n_real, n_steps+1) noise in rad/us."""
    n_real = beta.shape[0]
    g_c = np.exp(-dt / (2 * T1))
    g_p = np.exp(-dt / T1)
    phase = np.exp(-1j * beta * dt)
    out = []
    for t in times:
        pulses = PROTOCOLS[name]["build"](t)
        n_steps = int(round(t / dt))
        idx = [0] + [int(round(tp / dt)) for tp, _ in pulses] + [n_steps]
        r01 = np.full(n_real, 0.5 + 0j)
        r11 = np.full(n_real, 0.5)
        r00 = np.full(n_real, 0.5)
        for s in range(len(idx) - 1):
            for k in range(idx[s], idx[s + 1]):
                r01 = r01 * phase[:, k] * g_c
                r11 = r11 * g_p
                r00 = 1 - r11
            if s < len(pulses):
                U = rot(pulses[s][1], np.pi * (1 + eps))
                # rho' = U rho U^dagger, rho = [[r00, r01], [conj(r01), r11]]
                a, b = U[0, 0], U[0, 1]
                c, d = U[1, 0], U[1, 1]
                # compute full
                n01 = (a * r00 + b * np.conj(r01)) * np.conj(b) + (a * r01 + b * r11) * np.conj(d)
                n11 = (c * r00 + d * np.conj(r01)) * np.conj(c) + (c * r01 + d * r11) * np.conj(d)
                n00 = (a * r00 + b * np.conj(r01)) * np.conj(a) + (a * r01 + b * r11) * np.conj(b)
                r01, r11, r00 = n01, n11.real, n00.real
        bl = bloch_avg(r01, r11)
        out.append(dict(bloch=bl.tolist(), coherence=float(np.linalg.norm(bl)), coherence_xy=float(np.hypot(bl[0], bl[1]))))
    return out

def t2_eff(ts, cs, level=1 / np.e):
    ts = np.asarray(ts); cs = np.asarray(cs)
    below = np.where(cs <= level)[0]
    if len(below) == 0:
        return None
    i = below[0]
    if i == 0:
        return float(ts[0])
    c0, c1 = cs[i - 1], cs[i]
    return float(ts[i - 1] + (c0 - level) / (c0 - c1) * (ts[i] - ts[i - 1]))

def qutip_single(name, t, traj, dt, eps):
    pulses = PROTOCOLS[name]["build"](t)
    n_s = int(round(t / DT))
    idx = [0] + [int(round(tp / DT)) for tp, _ in pulses] + [n_s]
    rho = qutip.ket2dm((qutip.basis(2, 0) + qutip.basis(2, 1)).unit())
    cops = [np.sqrt(1 / T1) * qutip.basis(2, 0) * qutip.basis(2, 1).dag()]
    for s in range(len(idx) - 1):
        for k in range(idx[s], idx[s + 1]):
            Hk = 0.5 * float(traj[k]) * qutip.sigmaz()
            rho = qutip.mesolve(Hk, rho, [0, DT], c_ops=cops).states[-1]
        if s < len(pulses):
            P = qutip.sigmax() if pulses[s][1] == "X" else qutip.sigmay()
            U = (-0.5j * np.pi * (1 + eps) * P).expm()
            rho = U * rho * U.dag()
    return np.array([qutip.expect(qutip.sigmax(), rho), qutip.expect(qutip.sigmay(), rho), qutip.expect(qutip.sigmaz(), rho)])

def numpy_single(name, t, traj, eps):
    # reuse run_protocol with one realization, but return bloch
    res = run_protocol(name, [t], traj[None, :], DT, eps)
    return np.array(res[0]["bloch"])

def main():
    t_start = time.time()
    rng = np.random.default_rng(SEED)
    n_steps = int(round(T_MAX / DT))
    shape = make_noise(rng, N_REAL, n_steps, DT)
    times = np.round(np.linspace(0, T_MAX, 31), 6)

    def fid_t2(scale):
        res = run_protocol("FID", times, shape * scale, DT, 0.0)
        cs = [r["coherence"] for r in res]
        return t2_eff(times, cs)
    lo, hi = 1e-5, 2.0
    for _ in range(30):
        mid = np.sqrt(lo * hi)
        t2 = fid_t2(mid)
        if t2 is None or t2 > T2_TARGET:
            lo = mid
        else:
            hi = mid
    scale = float(np.sqrt(lo * hi))
    beta = shape * scale
    print(f"calibrated noise scale {scale:.5g}; FID T2 = {fid_t2(scale)}", flush=True)

    results = {}
    for eps in EPS_LIST:
        key = f"eps_{eps:.2f}"
        results[key] = {}
        for name in ORDER:
            res = run_protocol(name, times, beta, DT, eps)
            cs = [r["coherence"] for r in res]
            results[key][name] = dict(coherence=cs, bloch=[r["bloch"] for r in res],
                                      T2_eff_us=t2_eff(times, cs),
                                      coherence_at_50us=cs[10], coherence_at_100us=cs[20],
                                      coherence_at_150us=cs[-1])
            print(key, name, "T2_eff", results[key][name]["T2_eff_us"], "C(150)", round(cs[-1], 4), flush=True)

    val = []
    for eps in [0.0, 0.02]:
        for name in ["FID", "Hahn", "XY4", "Fibonacci", "FibXY8", "XY4x3"]:
            bq = qutip_single(name, 100.0, beta[0], DT, eps)
            bn = numpy_single(name, 100.0, beta[0], eps)
            val.append(dict(protocol=name, eps=eps, t_us=100.0, qutip_bloch=bq.tolist(), numpy_bloch=bn.tolist(),
                            max_abs_diff=float(np.max(np.abs(bq - bn)))))
            print("validation", eps, name, val[-1]["max_abs_diff"], flush=True)

    seqdoc = {}
    for name in ORDER:
        p = PROTOCOLS[name]["build"](1.0)
        edges = None
        if name == "Fibonacci":
            _, edges = seq_fib(fib_word(5), 1.0)
        if name == "FibXY8":
            _, edges = seq_fib(fib_word(6), 1.0)
        seqdoc[name] = dict(label=PROTOCOLS[name]["label"], n_pulses=PROTOCOLS[name]["n"],
                            pulse_times_fraction_of_t=[round(tp, 6) for tp, _ in p],
                            pulse_axes="".join(ax for _, ax in p),
                            interval_edges_fraction_of_t=None if edges is None else [round(float(e), 6) for e in edges])

    out = dict(
        experiment="LOGOS Quantum Labs Experiment 3 - dynamical decoupling: XY4 vs Fibonacci-timed quasiperiodic DD",
        cost="local simulation only, $0, no IBM Quantum runtime used",
        rig=platform.node(), python=sys.version.split()[0],
        versions=dict(qutip=qutip.__version__, numpy=np.__version__, scipy=scipy.__version__, matplotlib=matplotlib.__version__),
        model=dict(
            hamiltonian="H(t) = (1/2) b(t) sigma_z (rotating frame) + amplitude damping at rate 1/T1",
            T1_us=T1, T2_target_FID_us=T2_TARGET,
            noise=("1/f-like: sum of %d Ornstein-Uhlenbeck fluctuators, tau log-spaced %g..%g us (equal variance), "
                   "+ fast OU tau=%g us (quasi-white floor), + quasi-static Gaussian offset; relative std weights "
                   "(slow, fast, quasi-static) = (%g, %g, %g)") % (N_OU, TAU_OU[0], TAU_OU[-1], TAU_FAST, W_OU, W_FAST, W_QS),
            ou_correlation_times_us=TAU_OU.tolist(),
            noise_scale_per_unit_shape=scale,
            noise_std_b_rad_per_us=float(beta[:, 0].std()),
            noise_std_b_over_2pi_kHz=float(beta[:, 0].std() / (2 * np.pi) * 1e3),
            T2_interpretation=("138 us is taken as the FID (Ramsey) 1/e time of qubit 91 and used to calibrate the noise strength; "
                               "IBM's calibration reports T2 without saying Ramsey or echo"),
            n_realizations=N_REAL, seed=SEED, dt_us=DT, pulses="instantaneous rotations by pi*(1+eps)",
            metric="length of ensemble-averaged Bloch vector (frame independent); ideal final states are equatorial so C = sqrt(<X>^2+<Y>^2)",
            T2_eff_definition="first time coherence falls to 1/e, linear interpolation; null = still above 1/e at 150 us",
        ),
        sequences=seqdoc,
        fibonacci_words={f"S{n}": fib_word(n) for n in range(1, 7)},
        times_us=times.tolist(),
        results=results,
        validation_vs_qutip_mesolve=val,
    )
    out["runtime_s"] = round(time.time() - t_start, 1)
    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
    os.makedirs(os.path.dirname(OUT_PNG), exist_ok=True)
    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(out, f, indent=2)
    print("saved", OUT_JSON, "runtime", out["runtime_s"])

if __name__ == "__main__":
    main()
