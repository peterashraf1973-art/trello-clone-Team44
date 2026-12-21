import { Link } from "react-router-dom";

// Public privacy policy (/privacy). Google requires this link to publish
// "Sign in with Google". Keep it in step with what the app really stores.
const CONTACT = "orbito6767@gmail.com";
const UPDATED = "December 22, 2026";

const sections = [
  {
    title: "Who we are",
    body: [
      "Orbito is a student project built by Team 44 at Ain Shams University: a board app for organizing work into workspaces, boards and cards. It is not a commercial service.",
    ],
  },
  {
    title: "What we collect",
    list: [
      "Account details: your name, email address and, if you sign up with a password, a securely hashed version of it (we never store the password itself).",
      "If you use Sign in with Google: your Google account ID, name, email address and profile picture. We only ask Google for this basic profile information.",
      "Profile details you choose to add, such as a display name, bio or header color.",
      "What you create in the app: workspaces, boards, cards, comments, chat messages, invites and notifications.",
      "Technical data needed to keep you signed in: a login token stored in your browser. We do not use advertising or tracking cookies.",
    ],
  },
  {
    title: "How we use it",
    list: [
      "To create your account, sign you in and keep you signed in if you choose \"Keep me signed in\".",
      "To send account emails, such as email verification and password reset links.",
      "To show your work to you and to the people you share a workspace with.",
      "To generate AI summaries when you ask for one: the relevant board content is sent to Google's Gemini service to produce the summary.",
    ],
  },
  {
    title: "Who handles your data",
    body: [
      "We do not sell your data or share it for advertising. To run the app we use these services, which process data only on our behalf:",
    ],
    list: [
      "MongoDB Atlas: stores the database.",
      "Render: runs the app's server. Vercel: hosts the website.",
      "Brevo: sends account emails.",
      "Google: Sign in with Google and Gemini AI summaries.",
    ],
  },
  {
    title: "Keeping and deleting your data",
    body: [
      "We keep your data while your account exists. To delete your account and its data, or to ask what we hold about you, email us at the address below and we will handle it as soon as we can.",
    ],
  },
  {
    title: "Security",
    body: [
      "Passwords are hashed with bcrypt, email and reset links expire and can only be used once, and changing your password signs out your other sessions. No system is perfectly secure, so please use a password you don't use elsewhere.",
    ],
  },
  {
    title: "Changes",
    body: [
      "If we change this policy, we'll update this page and the date at the top.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#f3f5f8] px-5 py-12 text-[#1d2433]">
      <article className="mx-auto max-w-2xl rounded-2xl bg-white p-8 shadow-sm sm:p-10">
        <Link to="/" className="text-sm font-semibold text-[#2e5e8e] underline">
          ← Back to Orbito
        </Link>
        <h1 className="mt-6 text-3xl font-bold">Privacy policy</h1>
        <p className="mt-2 text-sm text-[#5b6475]">Last updated: {UPDATED}</p>

        {sections.map((s) => (
          <section key={s.title} className="mt-8">
            <h2 className="text-xl font-semibold">{s.title}</h2>
            {s.body?.map((p) => (
              <p key={p} className="mt-3 leading-relaxed text-[#3d4556]">{p}</p>
            ))}
            {s.list && (
              <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-[#3d4556]">
                {s.list.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </section>
        ))}

        <section className="mt-8">
          <h2 className="text-xl font-semibold">Contact</h2>
          <p className="mt-3 leading-relaxed text-[#3d4556]">
            Questions or deletion requests:{" "}
            <a href={`mailto:${CONTACT}`} className="font-semibold text-[#2e5e8e] underline">
              {CONTACT}
            </a>
          </p>
        </section>
      </article>
    </main>
  );
}
