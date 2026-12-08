import { redirect } from "next/navigation";

/** "/" → the middleware already sends signed-out visitors to /welcome or /login. */
export default function Home() {
  redirect("/dashboard");
}
