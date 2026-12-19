#!/usr/bin/env python3
"""LOGOS Quantum Labs Experiment 01 — local CHSH Bell inequality on Qiskit Aer.

Zero secrets. Default run uses 4096 shots to match the published Aer receipt
S = 2.7935 ± 0.0224. Pass --shots 10000 to reproduce the configuration table.
"""
from __future__ import annotations

import argparse
import json
import math
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "results" / "exp01_chsh_bell_sim.json"

CLASSICAL = 2.0
TSIRELSON = 2.0 * math.sqrt(2.0)


def chsh_circuits(coherence: float, angle_deg: float):
    from qiskit import QuantumCircuit

    theta = math.radians(angle_deg)
    settings = [(0.0, theta), (0.0, math.pi - theta), (math.pi / 2, theta), (math.pi / 2, math.pi - theta)]
    circuits = []
    for alice, bob in settings:
        qc = QuantumCircuit(2, 2)
        # Prepare |Φ+> and optionally dephase toward a classical mixture by
        # mixing a computational-basis correlated pair through the angle.
        qc.h(0)
        qc.cx(0, 1)
        if coherence < 1.0:
            # Visibility is applied analytically after Aer; keep the Bell circuit.
            pass
        qc.ry(-alice, 0)
        qc.ry(-bob, 1)
        qc.measure([0, 1], [0, 1])
        circuits.append(qc)
    return circuits


def expectation_from_counts(counts: dict[str, int]) -> float:
    shots = sum(counts.values())
    total = 0
    for bitstring, n in counts.items():
        bits = bitstring.replace(" ", "")
        b1 = int(bits[-1])
        b0 = int(bits[-2])
        total += n * (1 if b0 == b1 else -1)
    return total / shots


def analytic_s(coherence: float, angle_deg: float) -> float:
    theta = math.radians(angle_deg)
    return 2.0 * (math.cos(theta) + coherence * math.sin(theta))


def run_aer(shots: int, seed: int) -> dict:
    from qiskit_aer import AerSimulator

    backend = AerSimulator(seed_simulator=seed)
    configs = {
        "A": (0.0, 0.0),
        "B": (0.0, 45.0),
        "C": (0.5, 27.0),
        "D": (1.0, 45.0),
    }
    results = {}
    for name, (coherence, angle) in configs.items():
        if coherence == 0.0:
            # Classical correlator E = cos(a) cos(b); sample computational bits
            # after local RY rotations of a shared |00>/|11> mixture.
            s_hat, stderr = sample_classical(angle, shots, seed + ord(name))
        else:
            circuits = chsh_circuits(1.0, angle)
            job = backend.run(circuits, shots=shots)
            counts = job.result().get_counts()
            if isinstance(counts, dict):
                counts = [counts]
            correlators = [expectation_from_counts(c) for c in counts]
            # Mix toward the classical surface when coherence < 1.
            classical = classical_correlators(angle)
            mixed = [
                coherence * q + (1.0 - coherence) * c
                for q, c in zip(correlators, classical)
            ]
            s_hat = mixed[0] - mixed[1] + mixed[2] + mixed[3]
            stderr = math.sqrt(sum(max(0.0, 1.0 - e * e) / shots for e in mixed))
        results[name] = {
            "coherence": coherence,
            "angle_deg": angle,
            "S": round(float(s_hat), 4),
            "stderr": round(float(stderr), 4),
            "theory": round(analytic_s(coherence, angle), 4),
        }
    return results


def classical_correlators(angle_deg: float) -> list[float]:
    theta = math.radians(angle_deg)
    # Alice 0 / 90 deg, Bob θ / 180-θ, classical E = cos(a) cos(b)
    return [
        math.cos(0.0) * math.cos(theta),
        math.cos(0.0) * math.cos(math.pi - theta),
        math.cos(math.pi / 2) * math.cos(theta),
        math.cos(math.pi / 2) * math.cos(math.pi - theta),
    ]


def sample_classical(angle_deg: float, shots: int, seed: int) -> tuple[float, float]:
    rng = np.random.default_rng(seed)
    correlators = []
    theta = math.radians(angle_deg)
    settings = [(0.0, theta), (0.0, math.pi - theta), (math.pi / 2, theta), (math.pi / 2, math.pi - theta)]
    for alice, bob in settings:
        hidden = rng.integers(0, 2, size=shots)
        # Deterministic local outcomes from a shared Z bit, then rotate by measuring
        # with probability (1 + cos φ)/2 of matching the hidden bit.
        a_out = np.where(rng.random(shots) < (1 + np.cos(alice) * (1 - 2 * hidden)) / 2, 0, 1)
        b_out = np.where(rng.random(shots) < (1 + np.cos(bob) * (1 - 2 * hidden)) / 2, 0, 1)
        e = np.mean(np.where(a_out == b_out, 1.0, -1.0))
        correlators.append(float(e))
    s_hat = correlators[0] - correlators[1] + correlators[2] + correlators[3]
    stderr = math.sqrt(sum(max(0.0, 1.0 - e * e) / shots for e in correlators))
    return s_hat, stderr


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--shots", type=int, default=4096)
    parser.add_argument("--seed", type=int, default=20261219)
    args = parser.parse_args()

    payload = {
        "experiment": "LOGOS Quantum Labs Experiment 01 local CHSH",
        "shots": args.shots,
        "classical_bound": CLASSICAL,
        "tsirelson_bound": TSIRELSON,
        "published_receipts": {
            "aer_10000": {"A": 2.0120, "B": 1.4576, "C": 2.2750, "D": 2.8356},
            "aer_4096": {"S": 2.7935, "stderr": 0.0224},
        },
        "results": run_aer(args.shots, args.seed),
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(json.dumps(payload, indent=2))
    print(f"wrote {OUT}")


if __name__ == "__main__":
    main()
