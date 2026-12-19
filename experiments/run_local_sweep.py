r"""
LOGOS Quantum Labs - Reusable Local Dynamical Decoupling Parameter Sweep Runner
LOGOS Quantum Labs, a division of Cinder & Crown LLC - Station 3 (Phoenix rig)

Runs fast, zero-RU local Monte Carlo sweeps of dynamical decoupling pulse sequences
across noise correlation times (tau_c) and pulse flip-angle errors (eps) on the Phoenix rig,
writing timestamped JSON and Markdown summaries automatically.

Usage:
  python run_local_sweep.py                              # default quick sweep
  python run_local_sweep.py --trajectories 300 --t-max 200 --tau-list 5,20,100,500
"""
import argparse
import datetime
import json
import os
import time
import numpy as np

ROOT = os.path.dirname(os.path.abspath(__file__))
RESULTS = os.path.join(ROOT, "results")
os.makedirs(RESULTS, exist_ok=True)

SEQUENCES = {
    "FID":       {"fracs": [], "axes": ""},
    "Hahn":      {"fracs": [0.5], "axes": "X"},
    "CPMG4":     {"fracs": [0.125, 0.375, 0.625, 0.875], "axes": "XXXX"},
    "XY4":       {"fracs": [0.125, 0.375, 0.625, 0.875], "axes": "XYXY"},
    "UDD4":      {"fracs": [float(np.sin(np.pi * j / 10.0) ** 2) for j in range(1, 5)], "axes": "XYXY"},
    "Fibonacci": {"fracs": [0.236068, 0.381966, 0.618034, 0.854102], "axes": "XYXY"},
    "XY4x3":     {"fracs": [(2 * k + 1) / 24.0 for k in range(12)], "axes": "XYXYXYXYXYXY"},
    "Fib12":     {
        "fracs": [
            0.090170, 0.145898, 0.236068, 0.326238, 0.381966, 0.472136,
            0.527864, 0.618034, 0.708204, 0.763932, 0.854102, 0.944272,
        ],
        "axes": "XYXYXYXYXYXY",
    },
}


def rot_axis(axis, angle):
    c, s = np.cos(angle), np.sin(angle)
    if axis == "X":
        return np.array([[1.0, 0.0, 0.0], [0.0, c, -s], [0.0, s, c]])
    if axis == "Y":
        return np.array([[c, 0.0, s], [0.0, 1.0, 0.0], [-s, 0.0, c]])
    raise ValueError(axis)


def simulate_sequence(seq_name, times_us, tau_c_us, sigma_rad_per_us, t1_us, eps, n_traj, rng, dt_us=0.5):
    """Exact Bloch-vector propagation under Ornstein-Uhlenbeck Z-dephasing + T1 damping."""
    spec = SEQUENCES[seq_name]
    pulse_mats = [rot_axis(ax, np.pi * (1.0 + eps)) for ax in spec["axes"]]
    coherences = []

    for t_tot in times_us:
        if t_tot <= 0.0:
            v = np.tile(np.array([1.0, 0.0, 0.0]), (n_traj, 1))
            for M in pulse_mats:
                v = v @ M.T
            mean_v = v.mean(axis=0)
            coherences.append(float(np.hypot(mean_v[0], mean_v[1])))
            continue

        n_steps = max(4, int(round(t_tot / dt_us)))
        dt = t_tot / n_steps
        alpha = np.exp(-dt / tau_c_us)
        noise_step = sigma_rad_per_us * np.sqrt(max(1.0 - alpha * alpha, 0.0))

        # Generate OU trajectories vectorized: (n_traj, n_steps)
        b = np.empty((n_traj, n_steps), dtype=float)
        b[:, 0] = rng.normal(0.0, sigma_rad_per_us, size=n_traj)
        for k in range(1, n_steps):
            b[:, k] = alpha * b[:, k - 1] + rng.normal(0.0, noise_step, size=n_traj)

        pulse_steps = [int(round(f * n_steps)) for f in spec["fracs"]]
        edges = [0] + pulse_steps + [n_steps]

        vx = np.ones(n_traj)
        vy = np.zeros(n_traj)
        vz = np.zeros(n_traj)

        for seg_idx in range(len(edges) - 1):
            a, e = edges[seg_idx], edges[seg_idx + 1]
            if e > a:
                phi = b[:, a:e].sum(axis=1) * dt
                seg_t = (e - a) * dt
                damp_xy = np.exp(-seg_t / (2.0 * t1_us))
                damp_z = np.exp(-seg_t / t1_us)
                cp, sp = np.cos(phi), np.sin(phi)
                nx = (cp * vx - sp * vy) * damp_xy
                ny = (sp * vx + cp * vy) * damp_xy
                nz = 1.0 - (1.0 - vz) * damp_z
                vx, vy, vz = nx, ny, nz
            if seg_idx < len(pulse_mats):
                M = pulse_mats[seg_idx]
                nx = M[0, 0] * vx + M[0, 1] * vy + M[0, 2] * vz
                ny = M[1, 0] * vx + M[1, 1] * vy + M[1, 2] * vz
                nz = M[2, 0] * vx + M[2, 1] * vy + M[2, 2] * vz
                vx, vy, vz = nx, ny, nz

        coherences.append(float(np.hypot(vx.mean(), vy.mean())))

    # Estimate T2_eff (first crossing of 1/e, or exponential tail estimate)
    inv_e = np.exp(-1.0)
    t2_eff = None
    for i in range(1, len(times_us)):
        if coherences[i] <= inv_e < coherences[i - 1]:
            frac = (coherences[i - 1] - inv_e) / max(coherences[i - 1] - coherences[i], 1e-12)
            t2_eff = float(times_us[i - 1] + frac * (times_us[i] - times_us[i - 1]))
            break
    if t2_eff is None and coherences[-1] > 1e-6:
        t2_eff = float(-times_us[-1] / np.log(min(coherences[-1], 0.999999)))

    return {"coherence": coherences, "C_end": float(coherences[-1]), "T2_eff_us": t2_eff}


def main():
    ap = argparse.ArgumentParser(description="LOGOS Quantum Labs reusable local DD parameter sweep")
    ap.add_argument("--sequences", default="FID,Hahn,XY4,Fibonacci,UDD4,XY4x3,Fib12")
    ap.add_argument("--tau-list", default="10,50,200", help="OU noise correlation times in us")
    ap.add_argument("--eps-list", default="0.0,0.02", help="Pulse flip-angle error fractions")
    ap.add_argument("--sigma", type=float, default=0.035, help="Noise std in rad/us")
    ap.add_argument("--t1", type=float, default=300.0, help="T1 in us")
    ap.add_argument("--t-max", type=float, default=150.0, help="Max evolution time in us")
    ap.add_argument("--n-points", type=int, default=7, help="Number of time points")
    ap.add_argument("--trajectories", type=int, default=200, help="Monte Carlo trajectories")
    ap.add_argument("--seed", type=int, default=20261219)
    args = ap.parse_args()

    seqs = [s.strip() for s in args.sequences.split(",") if s.strip()]
    taus = [float(x) for x in args.tau_list.split(",")]
    eps_list = [float(x) for x in args.eps_list.split(",")]
    times_us = [float(x) for x in np.linspace(0.0, args.t_max, args.n_points)]

    t0 = time.time()
    rng = np.random.default_rng(args.seed)
    sweep_rows = []

    for tau_c in taus:
        for eps in eps_list:
            row = {"tau_c_us": tau_c, "eps": eps, "results": {}}
            for s in seqs:
                row["results"][s] = simulate_sequence(
                    s, times_us, tau_c, args.sigma, args.t1, eps, args.trajectories, rng
                )
            ranked = sorted(seqs, key=lambda k: row["results"][k]["T2_eff_us"] or 0.0, reverse=True)
            row["winner"] = ranked[0]
            row["winner_T2_us"] = row["results"][ranked[0]]["T2_eff_us"]
            sweep_rows.append(row)

    stamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    json_path = os.path.join(RESULTS, f"local_sweep_{stamp}.json")
    md_path = os.path.join(RESULTS, f"local_sweep_{stamp}.md")
    latest_json = os.path.join(RESULTS, "local_sweep_latest.json")

    payload = {
        "generated_at": datetime.datetime.now().isoformat(timespec="seconds"),
        "runtime_s": round(time.time() - t0, 2),
        "config": vars(args),
        "times_us": times_us,
        "sweeps": sweep_rows,
    }
    for p in (json_path, latest_json):
        with open(p, "w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2)

    lines = [
        f"# LOGOS Quantum Labs Local DD Sweep ({stamp})",
        f"- Trajectories: {args.trajectories}, T1={args.t1} us, sigma={args.sigma} rad/us, runtime={payload['runtime_s']} s",
        "",
        "| tau_c (us) | eps | Winner | Winner T2_eff (us) | XY4 T2 (us) | Fib4 T2 (us) | XY4x3 T2 (us) | Fib12 T2 (us) |",
        "|---:|---:|---|---:|---:|---:|---:|---:|",
    ]
    for r in sweep_rows:
        res = r["results"]
        g = lambda k: f"{res[k]['T2_eff_us']:.1f}" if k in res and res[k]["T2_eff_us"] else "-"
        lines.append(
            f"| {r['tau_c_us']:.0f} | {r['eps']:.2f} | **{r['winner']}** | {r['winner_T2_us']:.1f} | {g('XY4')} | {g('Fibonacci')} | {g('XY4x3')} | {g('Fib12')} |"
        )
    with open(md_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")

    print(f"SWEEP DONE in {payload['runtime_s']}s -> {json_path}")
    print("\n".join(lines[3:]))


if __name__ == "__main__":
    main()
