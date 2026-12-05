import "server-only"; // build fails if browser code imports this

function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

export const serverEnv = () => ({
  gatewayUrl: required("GATEWAY_URL"),
  gatewayHost: required("GATEWAY_HOST"),
});