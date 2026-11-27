import NextAuth, { AuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { sendWelcomeEmail } from "@/lib/emails";
import { backendFetch } from "@/lib/backendClient";

const providers: AuthOptions["providers"] = [
  CredentialsProvider({
    name: "Credentials",
    credentials: {
      email: { label: "Email", type: "text" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials) {
      if (!credentials?.email || !credentials?.password) return null;
      try {
        const res = await backendFetch("/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: credentials.email, password: credentials.password }),
        });
        if (!res.ok) return null;
        const data = await res.json();
        if (data?.id === undefined || data?.id === null) return null;
        return {
          id: String(data.id),
          email: data.email ?? credentials.email,
          name: data.name ?? "",
        };
      } catch (err) {
        console.error("Credentials authorize error:", err);
        return null;
      }
    },
  }),
];

// Only add Google provider if credentials are configured
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  providers.unshift(
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      authorization: {
        params: {
          prompt: "consent",
          access_type: "offline",
          response_type: "code",
        },
      },
    })
  );
}

const authOptions: AuthOptions = {
  providers,
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  callbacks: {
    async signIn({ user, account }) {
      // For credentials provider, the backend already knows the user
      if (account?.provider === "credentials") return true;

      // For Google (or other OAuth), register/link the user in the backend
      if (account?.provider === "google") {
        const email = user.email;
        if (!email) return false;
        try {
          const res = await backendFetch("/auth/social-login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              provider: "google",
              providerId: account.providerAccountId,
              email,
              name: user.name || "",
              image: user.image || "",
            }),
          });

          if (!res.ok) {
            console.error("Backend social-login failed with status", res.status);
            return false;
          }

          const data = await res.json();
          if (data?.id === undefined || data?.id === null) {
            console.error("Backend social-login returned no user id");
            return false;
          }
          // Store the backend user ID on the user object so jwt callback can pick it up
          (user as any).backendId = String(data.id);

          // Send welcome email for newly created OAuth users
          if (data.created) {
            sendWelcomeEmail(email, user.name || "").catch((err: unknown) =>
              console.error("OAuth welcome email failed:", err)
            );
          }
        } catch (err) {
          // Never sign in with an id the backend doesn't know about.
          console.error("Social login backend call failed:", err);
          return false;
        }
        return true;
      }

      // Any other provider is not supported.
      return false;
    },

    async jwt({ token, user, account }: any) {
      if (user) {
        // Backend-assigned ID (OAuth) or the backend id returned by /auth/login.
        token.id = String(user.backendId ?? user.id);
        token.name = user.name;
        token.picture = user.image;
        token.provider = account?.provider;
      }
      return token;
    },

    async session({ session, token }: any) {
      session.user = session.user || {};
      // Only a backend user id is ever exposed; never fall back to the OAuth sub.
      (session.user as any).id = token.id ? String(token.id) : undefined;
      (session.user as any).name = token.name;
      (session.user as any).image = token.picture;
      (session.user as any).provider = token.provider;
      return session;
    },
  },
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST, authOptions };
