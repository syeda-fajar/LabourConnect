import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Button, ErrorBox, Input } from "../components/ui";

const ROLES = [
  { value: "customer", label: "I need work done" },
  { value: "worker", label: "I'm a worker" },
];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("customer");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
      });
      navigate(role === "worker" ? "/worker/profile" : "/", { replace: true });
    } catch (err) {
      setError(err.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto mt-6 w-full max-w-[400px] rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:mt-10">
      <h1 className="text-xl font-semibold text-gray-900">Create account</h1>
      <p className="mt-1 text-sm text-gray-600">
        Join LabourConnect as a customer or worker.
      </p>

      <div className="mt-4">
        <ErrorBox message={error} />
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div className="space-y-1.5">
          <span className="block text-sm font-medium text-gray-700">
            I want to
          </span>
          <div className="grid grid-cols-2 gap-2">
            {ROLES.map((option) => {
              const selected = role === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setRole(option.value)}
                  className={`rounded-lg border px-3 py-2.5 text-center text-sm font-medium transition ${
                    selected
                      ? "border-emerald-600 bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600"
                      : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <Input
          id="register-name"
          label="Full name"
          type="text"
          required
          autoComplete="name"
          placeholder="Ali Khan"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Input
          id="register-email"
          label="Email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Input
          id="register-password"
          label="Password"
          type="password"
          required
          autoComplete="new-password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Button type="submit" loading={loading} className="w-full">
          Create account
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-gray-600">
        Already have an account?{" "}
        <Link
          to="/login"
          className="font-medium text-emerald-600 hover:text-emerald-700"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}

