/** The page behind the shared link, which is also what the PDF shows. */
export async function passHtml(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`The pass page answered ${response.status}`);
  return response.text();
}
