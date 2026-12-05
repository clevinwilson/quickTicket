allow_k8s_contexts('docker-desktop')

watch_file('infra/k8s')

k8s_yaml([
    f for f in listdir('infra/k8s')
    if f.endswith('.yaml') or f.endswith('.yml')
])

# ---------------------------------------------------------------------------
# Environment variables
#
# The image never contains a .env - it is in .dockerignore on purpose, so one
# image can run in any environment. The pod gets its environment from a
# Kubernetes Secret instead, and in local dev that Secret is generated from
# auth/.env, which stays the single source of truth. In production the same
# Secret name is created by CI / Sealed Secrets / External Secrets, so the
# Deployment YAML does not change between environments.
#
# Two resources, because a Secret change alone does NOT reach a running
# container: env vars are read once, when the container starts. The second
# resource is what makes `edit .env -> pod has the new value` work.
# ---------------------------------------------------------------------------

# image, context, deployment, host port, env file
SERVICES = [
    ('clevinmw/auth', 'auth', 'auth-deployment', 3000, 'auth/.env'),
]

for (_image, _context, deployment, _port, env_file) in SERVICES:
    secret_name = deployment.replace('-deployment', '') + '-secrets'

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

for (image, context, deployment, host_port, env_file) in SERVICES:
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
        resource_deps=[deployment.replace('-deployment', '') + '-secrets'],
    )

# ---------------------------------------------------------------------------
# Client (Next.js) - kept out of SERVICES because it has no .env/Secret, no
# `dev` build target and no src/ folder (Next uses app/). Code changes are
# synced into the container and picked up by `next dev`'s own hot reload;
# a dependency change rebuilds the image.
# ---------------------------------------------------------------------------
docker_build(
    'clevinmw/client',
    'client',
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
)

# ---------------------------------------------------------------------------
# Gateway: http://quickticket.test -> localhost:80 -> Envoy proxy
#
# Docker Desktop's kind-based cluster can't provision LoadBalancer Services,
# so the Envoy proxy Service is a ClusterIP (see EnvoyProxy in gateway.yaml)
# and is reached through this port-forward while Tilt is running.
# Requires: Envoy Gateway installed (see gateway.yaml) and a hosts entry
#   127.0.0.1  quickticket.test
# ---------------------------------------------------------------------------
#
# `kubectl port-forward svc/...` binds to ONE pod behind the Service and exits
# ("lost connection to pod") when that pod is replaced - e.g. when Envoy
# Gateway recreates the proxy after gateway.yaml is re-applied. Tilt does not
# restart a serve_cmd that exits, so the command is wrapped in a retry loop
# that reconnects to whichever proxy pod is current.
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


#client
local_resource(
    'client-secrets',
    cmd='kubectl create secret generic client-secrets --from-env-file=client/.env --dry-run=client -o yaml | kubectl apply -f -',
    deps=['client/.env'],
    labels=['secrets'],
)

local_resource(
    'client-secrets-reload',
    cmd='kubectl rollout restart deployment/client-depl',
    deps=['client/.env'],
    resource_deps=['client-depl'],
    auto_init=False,
    labels=['secrets'],
)