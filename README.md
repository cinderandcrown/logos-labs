# LOGOS Quantum Labs

**LOGOS Quantum Labs** is a division of **Cinder & Crown LLC**.

LOGOS Quantum Labs publishes verified IBM Quantum receipts, local Qiskit/QuTiP experiments, and an interactive browser sandbox. The founding brief is simple: **PC 2.0 — quantum computers on your desk**, with every hardware claim tied to a job ID.

- Organization: [https://cinderandcrown.si](https://cinderandcrown.si)
- Live app: [https://logoslabs.cinderandcrown.si](https://logoslabs.cinderandcrown.si)
- Repository: [https://github.com/cinderandcrown/logos-labs](https://github.com/cinderandcrown/logos-labs)
- License: MIT

> “In the beginning was the Word, and the Word was with God, and the Word was God. He was with God in the beginning. Through him all things were made; without him nothing was made that has been made.” — John 1:1–3 (ΛΟΓΟΣ)

## Verified results

| Run | Backend | Job / shots | CHSH S | Notes |
| --- | --- | --- | --- | --- |
| Local Aer A | Qiskit Aer | 10,000 shots | 2.0120 | 0% coherence, 0°, theory 2.0000 |
| Local Aer B | Qiskit Aer | 10,000 shots | 1.4576 | 0% coherence, 45°, theory 1.4142 |
| Local Aer C | Qiskit Aer | 10,000 shots | 2.2750 | 50% coherence, 27°, theory 2.2360 |
| Local Aer D | Qiskit Aer | 10,000 shots | 2.8356 | 100% coherence, 45°, theory 2.8284 |
| Ideal Aer | Qiskit Aer | 4,096 shots | 2.7935 ± 0.0224 | Config D sampler receipt |
| IBM Kingston baseline | `ibm_kingston` Heron r2 | `dcjd3vu3bgfs73dotnd0` · 4,096 shots · 7 s QPU | 2.6821 ± 0.0232 | Default layout, unmitigated SamplerV2, ~29σ above 2.0000 |
| IBM Kingston tuned | `ibm_kingston` Heron r2 | `dcjdg7cs3rfc73basd70` · 4,096 shots · 8 s QPU | 2.7937 ± 0.0218 | Pair (91, 98), `optimization_level=3`, EstimatorV2 `resilience_level=1` TREX + XY4, +0.1116 gain, 76% noise gap closed, 36.4σ above 2.0000 |

Champion pair calibration, selected out of 176 pairs:

- CZ gate error `0.00149`
- Readout error `0.00220` / `0.00623`
- T1 `300.2 / 201.4 µs`
- T2 `138.3 / 84.6 µs`

### Experiment 02 — honest science

8-qubit prime/Fibonacci study versus 200 random baselines:

- Random mean: **1.131 bits**
- Primes: **1.417 bits**
- Prime + Fibonacci: **1.535 bits**
- Prime XOR Fibonacci: **1.219 bits**
- Pure Fibonacci: **0.030 bits**

Primes, prime+fib, and prime XOR fib sat near the random baseline. Pure Fibonacci collapsed because Fibonacci ratios approach integers. That is arithmetic, not new physics.

### Experiment 03 & 03b — Dynamical Decoupling (Simulation → Real Hardware)

- **Exp 03 (local QuTiP sim, $0):** Periodic XY4 beat Fibonacci-timed pulses at matched pulse counts (4p: `500.2` vs `375.8 µs`; 12p: `569.5` vs `538.2 µs`). Script: `experiments/exp03_dd_xy4_vs_fibonacci.py`.
- **Exp 03b (real `ibm_kingston` hardware, Job `dcjfoqe3bgfs73dp121g`, Qubit 91):** 42 interleaved circuits × 1,536 shots (`0.462 RU`, 25.6 s QPU). Periodic XY4 beat Fibonacci at **both** matched pulse counts on real superconducting hardware:

| Sequence | Pulses | P(|+>) at 150 µs | Fitted T2_eff (µs) | R² |
| --- | ---: | ---: | ---: | ---: |
| FID baseline | 0 | 0.393 ± 0.012 | 33.5 ± 1.4 | 0.857 |
| Fibonacci-4 (`ABAAB`) | 4 | 0.596 ± 0.013 | 101.7 ± 3.7 | 0.986 |
| Fibonacci-12 | 12 | 0.641 ± 0.012 | 120.4 ± 4.3 | 0.989 |
| Hahn Echo | 1 | 0.667 ± 0.012 | 124.2 ± 4.4 | 0.992 |
| **Periodic XY4** | 4 | 0.657 ± 0.012 | **129.4 ± 4.6** | 0.998 |
| **Periodic XY4 × 3** | 12 | **0.692 ± 0.012** | **134.7 ± 4.8** | 0.983 |

Scripts: `experiments/exp03b_ibm_dd_hardware.py`, `experiments/plot_exp03b_ibm_dd.py`, `experiments/run_local_sweep.py`. Raw receipt: `data/exp03b_ibm_dd_hardware.json`. Chart: `public/receipts/exp03b_ibm_dd_hardware.png`.

## Interactive web sandbox

The Next.js app at the repository root is a client-side quantum telemetry deck:

1. Hero command deck with live field canvas and telemetry ticker
2. Playable CHSH lab with real density-matrix math
3. Two-qubit Bloch / gate sandbox with OpenQASM 3.0 readout
4. 156-qubit `ibm_kingston` heavy-hex explorer
5. Receipt lightbox and citation block

### Web setup

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Production build:

```bash
npm run build
npm start
```

## Python experiments

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r experiments/requirements.txt
python experiments/exp01_chsh_bell_sim.py --shots 4096
python experiments/exp01_ibm_kingston_tuned.py
python experiments/exp02_prime_fibonacci_entanglement.py
python experiments/exp03_dd_xy4_vs_fibonacci.py
```

`exp01_ibm_kingston_tuned.py` is a dry run. It rebuilds the published circuit and records the verified job receipt. It never reads or stores IBM tokens.

## Citation

See `CITATION.cff`. Machine-readable receipts live in `data/receipts.json`. Charts live in `public/receipts/`.

## Contact

LOGOS Quantum Labs, a division of Cinder & Crown LLC — [https://cinderandcrown.si](https://cinderandcrown.si)
