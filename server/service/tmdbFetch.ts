const TMDB_URL = "https://api.themoviedb.org/3/";

export async function fetchTMDB<T>(path: string, params?: URLSearchParams): Promise<T> {
  const url = new URL(path.replace(/^\/+/, ""), TMDB_URL);
  const query = new URLSearchParams(params);

  for (const [key, value] of new URLSearchParams(url.search)) {
    if (!query.has(key)) {
      query.set(key, value);
    }
  }

  query.set("language", "es-AR");
  url.search = query.toString();

  let response: Response;
  try {
    response = await fetch(url, {
      headers: {
        accept: "application/json",
        Authorization: `Bearer ${process.env.TMDB_API_KEY}`,
      },
    });
  } catch (error) {
    console.error("TMDb request failed:", error);
    throw new Error("Error en TMDb");
  }

  if (!response.ok) {
    const body = await response.text();
    console.error(`TMDb error: ${response.status} for ${url.pathname}${url.search}: ${body}`);
    throw new Error("Error en TMDb");
  }

  try {
    return await response.json();
  } catch (error) {
    console.error("TMDb returned invalid JSON:", error);
    throw new Error("Error en TMDb");
  }
}
