/* Newsletter signup.
   TODO: connect this to a real backend route (for example POST /newsletter) when one exists.
   Right now it only waits a moment and does NOT store the email anywhere. */
export async function subscribeToOffers(email) {
  void email;
  await new Promise((resolve) => setTimeout(resolve, 500));
}
