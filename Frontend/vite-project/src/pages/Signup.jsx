import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { signupUser } from "../services/api";

function Signup() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      setIsLoading(true);

      await signupUser({
        name: name.trim(),
        email: email.trim(),
        password,
      });

      navigate("/login");
    } catch (error) {
      setError(error.message || "Signup failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-base-200 px-4 py-10 text-base-content transition-colors duration-300">
      <div className="w-full max-w-md">
        {/* Brand */}
        <Link to="/" className="mb-8 flex items-center justify-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-blue-600 text-2xl font-black text-white shadow-lg shadow-violet-500/25">
            S
          </span>
          <span className="text-2xl font-black tracking-tight">
            Social<span className="text-primary">App</span>
          </span>
        </Link>

        {/* Signup card */}
        <section className="card overflow-hidden border border-base-300 bg-base-100 shadow-2xl shadow-base-300/20">
          <div className="h-2 bg-gradient-to-r from-violet-600 via-fuchsia-500 to-blue-500" />

          <div className="card-body gap-6 p-6 sm:p-9">
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-primary/10 text-3xl">
                ✨
              </div>

              <h1 className="text-3xl font-black tracking-tight">
                Join our community
              </h1>

              <p className="mt-2 text-sm leading-6 text-base-content/60">
                Create your account and start connecting with people.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="form-control">
                <label htmlFor="name" className="label">
                  <span className="label-text font-semibold">Full name</span>
                </label>

                <input
                  id="name"
                  type="text"
                  placeholder="Enter your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  maxLength={80}
                  required
                  className="input input-bordered w-full rounded-xl focus:border-primary"
                />
              </div>

              <div className="form-control">
                <label htmlFor="email" className="label">
                  <span className="label-text font-semibold">
                    Email address
                  </span>
                </label>

                <input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                  className="input input-bordered w-full rounded-xl focus:border-primary"
                />
              </div>

              <div className="form-control">
                <label htmlFor="password" className="label">
                  <span className="label-text font-semibold">Password</span>
                </label>

                <input
                  id="password"
                  type="password"
                  placeholder="Create a password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                  className="input input-bordered w-full rounded-xl focus:border-primary"
                />

                <label className="label">
                  <span className="label-text-alt text-base-content/50">
                    Use a password that meets your app's requirements.
                  </span>
                </label>
              </div>

              {error && (
                <div role="alert" className="alert alert-error text-sm">
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={
                  isLoading || !name.trim() || !email.trim() || !password
                }
                className="btn btn-primary w-full rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-md shadow-violet-500/20 hover:from-violet-700 hover:to-blue-700"
              >
                {isLoading ? (
                  <>
                    <span className="loading loading-spinner loading-sm" />
                    Creating account...
                  </>
                ) : (
                  "Create account →"
                )}
              </button>
            </form>

            <div className="divider text-xs text-base-content/40">
              ALREADY A MEMBER?
            </div>

            <p className="text-center text-sm text-base-content/70">
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-bold text-primary hover:underline"
              >
                Sign in
              </Link>
            </p>
          </div>
        </section>

        <p className="mt-6 text-center text-xs text-base-content/50">
          Connect. Share. Belong.
        </p>
      </div>
    </main>
  );
}

export default Signup;
