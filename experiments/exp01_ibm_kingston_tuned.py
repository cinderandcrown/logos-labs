#!/usr/bin/env python3
"""LOGOS Quantum Labs Experiment 01 — ibm_kingston tuned CHSH configuration.

This script is zero-secret. It rebuilds the published circuit and mitigation
settings, then stops. Hardware submission requires a local IBM Quantum account
already configured on the machine; no tokens are stored in this repository.

Published receipt (do not edit):
  Job dcjdg7cs3rfc73basd70
  pair (91, 98), optimization_level=3
  EstimatorV2 resilience_level=1 (TREX) + XY4 dynamical decoupling
  4096 shots, 8 s QPU
  S = 2.7937 ± 0.0218
"""
from __future__ import annotations

import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "results" / "exp01_ibm_kingston_tuned.json"

PUBLISHED = {
    "backend": "ibm_kingston",
    "job_id": "dcjdg7cs3rfc73basd70",
    "pair": [91, 98],
    "optimization_level": 3,
    "estimator": "EstimatorV2",
    "resilience_level": 1,
    "dynamical_decoupling": "XY4",
    "shots": 4096,
    "qpu_seconds": 8,
    "S": 2.7937,
    "stderr": 0.0218,
    "baseline_job_id": "dcjd3vu3bgfs73dotnd0",
    "baseline_S": 2.6821,
    "baseline_stderr": 0.0232,
}


def build_circuits():
    from qiskit import QuantumCircuit

    theta = math.pi / 4
    settings = [
        (0.0, theta),
        (0.0, math.pi - theta),
        (math.pi / 2, theta),
        (math.pi / 2, math.pi - theta),
    ]
    circuits = []
    for alice, bob in settings:
        qc = QuantumCircuit(2, name=f"chsh_{alice:.2f}_{bob:.2f}")
        qc.h(0)
        qc.cx(0, 1)
        qc.ry(-alice, 0)
        qc.ry(-bob, 1)
        circuits.append(qc)
    return circuits


def main() -> None:
    circuits = build_circuits()
    payload = {
        "experiment": "LOGOS Quantum Labs Experiment 01 ibm_kingston tuned CHSH",
        "mode": "dry-run",
        "published_receipt": PUBLISHED,
        "circuits_openqasm": [circuit.qasm() if hasattr(circuit, "qasm") else str(circuit) for circuit in circuits],
        "note": "No IBM credentials are read or stored. Re-run on hardware only from a locally authenticated environment.",
    }
    try:
        from qiskit.qasm3 import dumps

        payload["circuits_openqasm"] = [dumps(circuit) for circuit in circuits]
    except Exception:
        payload["circuits_openqasm"] = [str(circuit) for circuit in circuits]

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(json.dumps({k: payload[k] for k in ("experiment", "mode", "published_receipt", "note")}, indent=2))
    print(f"wrote {OUT}")


if __name__ == "__main__":
    main()
