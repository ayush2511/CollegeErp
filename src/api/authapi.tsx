import axios from "axios";

const API_URL = import.meta.env.VITE_LOGIN_API_URL ?? 'https://localhost:7177/api/Auth/login';

export const loginUser = async (data: {
  email: string;
  password: string;
}) => {
  const response = await axios.post(API_URL, {
    email: data.email,
    password: data.password,
  });

  return response.data;
};