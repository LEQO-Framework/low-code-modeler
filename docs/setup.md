# Advanced Setup

The [Quick Start](../README.md#quick-start) is sufficient for modeling and for executing OpenQASM circuits. This page describes the optional parts.

- [Execute Qiskit code](#execute-qiskit-code)
- [Execute workflows with Python services (OpenTOSCA)](#execute-workflows-with-python-services-opentosca)
- [Execute workflows with clustering blocks (QHAna)](#execute-workflows-with-clustering-blocks-qhana)
- [Pattern integration](#pattern-integration)
- [Local Docker settings](#local-docker-settings)

## Execute Qiskit code

Qonstruct can always generate, copy, and download Qiskit code. To also execute it with the **Execute** button, Qunicorn must be allowed to run Python code, which is disabled by default. `docker-compose.qiskit.yml` enables it:

```bash
docker compose -f docker-compose.yml -f docker-compose.qiskit.yml up --build
```

> [!WARNING]
> Qunicorn then executes **any** Python code it receives. Its port is therefore only reachable from your own computer. Do not use this setting on a public server.

Add `-f docker-compose.override.yml` before `-f docker-compose.qiskit.yml` if you use [local Docker settings](#local-docker-settings). Docker Compose v2.24.4 or newer is required.

**In the modeler:**

1. Click **Model Transformation** and select **Qiskit** as compilation target. If the model contains blocks that are not supported, they are listed in the dialog.
2. The generated code is shown when it is ready. You also find it in the **History**.
3. Click **Execute** and select a device, e.g. `aer_simulator` with the provider IBM for a local simulation. The model needs a measurement.

**With your own Python installation:** download the code and run it. It simulates the circuit with 500 shots.

```bash
pip install qiskit qiskit-aer
python <model>.py
```

## Execute workflows with Python services (OpenTOSCA)

Workflows that contain Python services require the OpenTOSCA ecosystem: OpenTOSCA Container, Winery, OpenTOSCA UI, the engines, and a Docker-in-Docker engine the services are deployed into.

The deployed services reach Camunda, Winery, and the OpenTOSCA Container through the published ports of the host. Therefore, set the IP address of your machine (not `localhost`) in `.env`:

```env
VITE_HOST_IP=<your-ip>
PUBLIC_HOSTNAME=<your-ip>
```

Then start the services with the `opentosca` profile:

```bash
docker compose --profile opentosca up --build
```

| Service             | URL                          |
|---------------------|------------------------------|
| Winery              | http://localhost:8093/winery |
| OpenTOSCA Container | http://localhost:1337        |
| OpenTOSCA UI        | http://localhost:8088        |

## Execute workflows with clustering blocks (QHAna)

Workflows that contain clustering blocks require the [QHAna plugin runner](https://github.com/UST-QuAntiL/qhana-plugin-runner): a server and a worker with the clustering plugins. Start them with the `qhana` profile:

```bash
docker compose --profile qhana up --build
```

Camunda reaches QHAna through the published port of the host. Therefore, enter the IP address of your machine (not `localhost`) as `IP Adresse` when starting a workflow in Camunda, and keep the default plugin port `5005`.

| Service       | URL                            |
|---------------|--------------------------------|
| QHAna plugins | http://localhost:5005/plugins/ |

## Pattern integration

Qonstruct can create and update pattern solutions and visualize the quantum computing patterns of an algorithm. This requires a database, QC-Atlas, the Pattern Atlas API, and the Pattern Atlas UI. They can be started with the [Docker setup of the QuantME Use Cases](https://github.com/UST-QuAntiL/QuantME-UseCases/tree/fix/2025-icse-docker/2025-icse/docker).

## Local Docker settings

Docker Compose automatically loads local settings from `docker-compose.override.yml`. Create it from the template:

```bash
cp docker-compose.override.example.yml docker-compose.override.yml
```

The template always starts the OpenTOSCA ecosystem and builds the LEQO backend from a local clone next to this repository (`../leqo-backend`) instead of using the published image. After changes to the backend, rebuild it with:

```bash
docker compose up -d --build leqo-backend
```

The template requires Docker Compose v2.18 or newer.
