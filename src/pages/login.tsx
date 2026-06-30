import { useState } from "react";

const LoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = async () => {
    const response = await login(email, password);
    console.log(response.data);
  };

  return (
    <div>
      <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
      <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" type="password" />
      <button onClick={handleLogin}>Login</button>
    </div>
  );
};

export default LoginPage;

async function login(email: string, password: string): Promise<{ data: any }> {
  try {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(errText || `Request failed with status ${res.status}`);
    }

    const json = await res.json();
    // Ensure we return an object with a `data` property as used by the caller
    return { data: json };
  } catch (error) {
    // Re-throw so caller can handle/log errors
    throw error;
  }
}
