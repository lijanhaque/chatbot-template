type FetchResponse = Pick<
  Response,
  "body" | "headers" | "status" | "statusText"
>

export function createResponseNormalizingFetch(
  fetchImplementation: (
    input: RequestInfo | URL,
    init?: RequestInit
  ) => Promise<FetchResponse>
): typeof fetch {
  return async (input, init) => {
    const response = await fetchImplementation(input, init)
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: [...response.headers.entries()],
    })
  }
}
