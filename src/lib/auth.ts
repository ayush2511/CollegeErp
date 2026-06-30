export type LoginPayload = {
  email: string;
  password: string;
};

export type LoginResponse = {
  token?: string;
  Token?: string;
  id?: number;
  email?: string;
  role?: string;
  name?: string;
  department?: string;
  redirectUrl?: string;
  message?: string;
  success?: boolean;
  [key: string]: unknown;
};

const getLoginEndpoint = () =>
  'http://localhost:5233/api/Auth/login';

export async function loginUser(
  payload: LoginPayload
): Promise<LoginResponse> {
  const response = await fetch(getLoginEndpoint(), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: payload.email,
      password: payload.password,
    }),
  });

  const data = (await response.json().catch(() => ({}))) as LoginResponse;

  if (!response.ok) {
    throw new Error(data.message || 'Login failed. Please try again.');
  }

  const token = data.token ?? data.Token;

  if (token) {
    localStorage.setItem('authToken', token);
  }

  return {
    ...data,
    token,
  };
}

export function isAuthenticated(): boolean {
  return Boolean(localStorage.getItem('authToken'));
}