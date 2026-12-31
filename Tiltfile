allow_k8s_contexts('docker-desktop')

# infra/k8s is shared by every environment, infra/k8s-dev is local only.
# infra/k8s-prod is for production and is deliberately never loaded by Tilt.
for folder in ['infra/k8s', 'infra/k8s-dev']:
    watch_file(folder)
    k8s_yaml([
        f for f in listdir(folder)
        if f.endswith('.yaml') or f.endswith('.yml')
    ])

# ===========================================================================
# Shared helpers
# ===========================================================================

# ---------------------------------------------------------------------------
# Environment variables
#
# The image never contains a .env - it is in .dockerignore on purpose, so one
# image can run in any environment. The pod gets its environment from a
# Kubernetes Secret instead, and in local dev that Secret is generated from
# the service's .env, which stays the single source of truth. In production
# the same Secret name is created by CI / Sealed Secrets / External Secrets,
# so the Deployment YAML does not change between environments.
#
# Two resources, because a Secret change alone does NOT reach a running
# container: env vars are read once, when the container starts. The second
# resource is what makes `edit .env -> pod has the new value` work.
# ---------------------------------------------------------------------------
def env_secret(secret_name, env_file, deployment):
    # 1. Turn the .env file into a generic (Opaque) Secret. --dry-run=client
    #    just prints the YAML, which is piped into apply, so this both creates
    #    and updates it. Values are base64-encoded by kubectl automatically.
    local_resource(
        secret_name,
        cmd='kubectl create secret generic %s --from-env-file=%s --dry-run=client -o yaml | kubectl apply -f -'
        % (secret_name, env_file),
        deps=[env_file],
        labels=['secrets'],
    )

    # 2. Restart the pod so it picks the new values up. auto_init=False keeps
    #    this from firing on `tilt up` (the pod is already starting with the
    #    current config); it then runs on every later edit of the .env file.
    local_resource(
        secret_name + '-reload',
        cmd='kubectl rollout restart deployment/%s' % deployment,
        deps=[env_file],
        resource_deps=[deployment],
        auto_init=False,
        labels=['secrets'],
    )

# ---------------------------------------------------------------------------
# Node/TypeScript service: `dev` build target with hot reload. A change in
# src/ is synced into the container and picked up by `node --watch`; a
# dependency change rebuilds the image.
# ---------------------------------------------------------------------------
def node_service(image, context, deployment, host_port, secret_name, extra_deps=[]):
    docker_build(
        image,
        context,
        target='dev',
        live_update=[
            fall_back_on([
                context + '/package.json',
                context + '/package-lock.json',
            ]),
            sync(context + '/src', '/app/src'),
        ],
    )

    k8s_resource(
        deployment,
        port_forwards='%d:3000' % host_port,
        labels=['services'],
        # The Secret has to exist before the pod starts, or the container
        # comes up with no MONGO_URI and crashes on boot.
        resource_deps=[secret_name] + extra_deps,
    )

# ===========================================================================
# Auth service  (http://localhost:3000)
# ===========================================================================
env_secret('auth-secrets', 'auth/.env', 'auth-deployment')
node_service('clevinmw/auth', 'auth', 'auth-deployment', 3000, 'auth-secrets')

# ===========================================================================
# Tickets service  (http://localhost:3002)
# ===========================================================================
env_secret('tickets-secrets', 'tickets/.env', 'tickets-deployment')
node_service('clevinmw/tickets', 'tickets', 'tickets-deployment', 3002, 'tickets-secrets', extra_deps=['tickets-mongo-init'])

# ===========================================================================
# Orders service  (http://localhost:3003)
# ===========================================================================
env_secret('orders-secrets', 'orders/.env', 'orders-deployment')
node_service('clevinmw/orders', 'orders', 'orders-deployment', 3003, 'orders-secrets', extra_deps=['orders-mongo-init'])

# ===========================================================================
# Client (Next.js)  (http://localhost:3001)
#
# Not a node_service(): it has no `dev` build target and no src/ folder (Next
# uses app/). Code changes are synced into the container and picked up by
# `next dev`'s own hot reload; a dependency change rebuilds the image.
# ===========================================================================
env_secret('client-secrets', 'client/.env', 'client-depl')

docker_build(
    'clevinmw/client',
    'client',
    target='dev'
    live_update=[
        fall_back_on([
            'client/package.json',
            'client/package-lock.json',
        ]),
        sync('client', '/app'),
    ],
)

k8s_resource(
    'client-depl',
    port_forwards='3001:3000',  # 3000 on the host is already taken by auth
    labels=['services'],
    resource_deps=['client-secrets'],
)

# ===========================================================================
# Gateway: http://quickticket.test -> localhost:80 -> Envoy proxy
#
# Docker Desktop's kind-based cluster can't provision LoadBalancer Services,
# so the Envoy proxy Service is a ClusterIP (see EnvoyProxy in gateway.yaml)
# and is reached through this port-forward while Tilt is running.
# Requires: Envoy Gateway installed (see gateway.yaml) and a hosts entry
#   127.0.0.1  quickticket.test
#
# `kubectl port-forward svc/...` binds to ONE pod behind the Service and exits
# ("lost connection to pod") when that pod is replaced - e.g. when Envoy
# Gateway recreates the proxy after gateway.yaml is re-applied. Tilt does not
# restart a serve_cmd that exits, so the command is wrapped in a retry loop
# that reconnects to whichever proxy pod is current.
# ===========================================================================
_PF = 'kubectl port-forward -n envoy-gateway-system svc/envoy-quickticket 80:80'

local_resource(
    'gateway-port-forward',
    serve_cmd=(
        ['powershell', '-NoProfile', '-Command',
         'while ($true) { %s; Write-Host "port-forward exited, retrying in 2s"; Start-Sleep 2 }' % _PF]
        if os.name == 'nt'
        else ['sh', '-c', 'while true; do %s; echo "port-forward exited, retrying in 2s"; sleep 2; done' % _PF]
    ),
    labels=['gateway'],
)


k8s_resource('kafka-depl', port_forwards='9092:9092', labels=['infra'])

# Creates the Kafka topics (auto-create is off). Lives in infra/kafka, not
# infra/k8s, because a Job can't be edited in place: it is deleted and
# re-created whenever its files change.
local_resource(
    'kafka-topics',
    cmd='kubectl delete job kafka-topics-init --ignore-not-found && kubectl apply -f infra/kafka/',
    deps=['infra/kafka'],
    resource_deps=['kafka-depl'],
    labels=['infra'],
)

# ---------------------------------------------------------------------------
# Makes <service>-mongo a one-node replica set (MongoDB transactions need one).
# Each Job lives in its own folder, infra/mongo/<service>, not infra/k8s,
# because a Job can't be edited in place: it is deleted and re-created
# whenever its files change. The data is not persisted, so if a Mongo pod
# restarts its replica set is lost: re-run the resource (refresh icon in Tilt,
# or `tilt trigger <service>-mongo-init`).
# ---------------------------------------------------------------------------
def mongo_replica_set(service):
    job = service + '-mongo-init'
    local_resource(
        job,
        cmd='kubectl delete job %s --ignore-not-found && kubectl apply -f infra/mongo/%s/ && kubectl wait --for=condition=complete --timeout=120s job/%s' % (job, service, job),
        deps=['infra/mongo/' + service],
        resource_deps=[service + '-mongo-depl'],
        labels=['infra'],
    )

mongo_replica_set('tickets')
mongo_replica_set('orders')
mongo_replica_set('payments')

# ===========================================================================
# Expiration service: no HTTP, so no port forward
# ===========================================================================
env_secret('expiration-secrets', 'expiration/.env', 'expiration-deployment')

docker_build(
    'clevinmw/expiration',
    'expiration',
    target='dev',
    live_update=[
        fall_back_on([
            'expiration/package.json',
            'expiration/package-lock.json',
        ]),
        sync('expiration/src', '/app/src'),
    ],
)

k8s_resource(
    'expiration-deployment',
    labels=['services'],
    resource_deps=['expiration-secrets', 'expiration-redis-depl', 'kafka-topics'],
)

k8s_resource('expiration-redis-depl', labels=['infra'])

# ===========================================================================
# Payments service  (http://localhost:3004)
# ===========================================================================
env_secret('payments-secrets', 'payments/.env', 'payments-deployment')
node_service('clevinmw/payments', 'payments', 'payments-deployment', 3004, 'payments-secrets', extra_deps=['payments-mongo-init'])
