export async function fetchExternalMorningBriefingAsync(
  location: DataEmailOption = Data_Email[0]
): Promise<DataEmail> {
  const weatherUrl = `https://jsonplaceholder.typicode.com/posts/users`;