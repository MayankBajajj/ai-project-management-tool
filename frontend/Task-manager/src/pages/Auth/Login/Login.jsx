import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import Input from "../../../components/Input/Input";
import Button from "../../../components/Button/Button";
import { loginSchema } from "../../../schemas/authSchemas";
import { loginThunk } from "../../../store/slices/authSlice";
import { getPendingInviteEmail, consumePostAuthRedirect } from "../../../utils/inviteRedirect";
import "./Login.css";

const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const status = useSelector((state) => state.auth.status);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: getPendingInviteEmail() },
  });

  const onSubmit = async (data) => {
    const result = await dispatch(loginThunk(data));
    if (loginThunk.fulfilled.match(result)) {
      navigate(consumePostAuthRedirect(result.payload.joinedProjectIds));
    }
  };

  return (
    <div className="auth-form">
      <h2>Welcome back</h2>
      <p className="text-muted">Log in to keep track of your team's work.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="auth-form__fields">
        <Input
          label="Email"
          type="email"
          placeholder="you@company.com"
          error={errors.email?.message}
          {...register("email")}
        />
        <Input
          label="Password"
          type="password"
          placeholder="••••••••"
          error={errors.password?.message}
          {...register("password")}
        />
        <Button type="submit" loading={status === "loading"} className="auth-form__submit">
          Log in
        </Button>
      </form>

      <p className="auth-form__switch">
        Don't have an account? <Link to="/signup">Sign up</Link>
      </p>
    </div>
  );
};

export default Login;
