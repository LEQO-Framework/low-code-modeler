FROM ghcr.io/ust-quantil/qhana-plugin-runner:main

# The LEQO backend calls fixed plugin versions, so the plugins are pinned to a commit
ARG QHANA_COMMIT=0ccada9d336a4525decd91de2351a4a7d30915c8

RUN mkdir --parents /app/plugins \
    && curl -fsSL https://github.com/UST-QuAntiL/qhana-plugin-runner/archive/$QHANA_COMMIT.tar.gz \
    | tar xz -C /app/plugins --strip-components=4 --wildcards \
        '*/stable_plugins/classical_ml/scikit_ml/classical_k_means' \
        '*/stable_plugins/classical_ml/scikit_ml/classical_k_medoids' \
        '*/stable_plugins/classical_ml/scikit_ml/optics-clustering' \
        '*/stable_plugins/quantum_ml/pennylane_qiskit_ml/quantum_k_means'

# Installing here instead of at the start keeps the start of the containers short
RUN python -m flask install && rm -rf /root/.cache
