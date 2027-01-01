const figmaMcpOrigin = "https://mcp.figma.com"
const figmaOAuthAuthorizationServerOrigin = "https://api.figma.com"

export function validateFigmaOAuthAuthorizationServer(
  serverUrl: string | URL,
  authorizationServerUrl: string | URL
) {
  const server = new URL(serverUrl)
  const authorizationServer = new URL(authorizationServerUrl)
  if (
    server.origin !== figmaMcpOrigin ||
    authorizationServer.origin !== figmaOAuthAuthorizationServerOrigin ||
    authorizationServer.protocol !== "https:" ||
    authorizationServer.username ||
    authorizationServer.password
  ) {
    throw new Error("Figma returned an unexpected OAuth authorization server.")
  }
}
