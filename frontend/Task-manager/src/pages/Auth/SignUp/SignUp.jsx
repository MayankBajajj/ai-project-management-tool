import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import Input from "../../../components/Input/Input";
import Button from "../../../components/Button/Button";
import { signUpSchema } from "../../../schemas/authSchemas";
import { registerThunk } from "../../../store/slices/authSlice";
import { getPendingInviteEmail, consumePostAuthRedirect } from "../../../utils/inviteRedirect";
import "../Login/Login.css";

const SignUp = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const status = useSelector((state) => state.auth.status);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(signUpSchema),
    defaultValues: { email: getPendingInviteEmail() },
  });

  const onSubmit = async ({ confirmPassword: _confirmPassword, ...data }) => {
    const result = await dispatch(registerThunk(data));
    if (registerThunk.fulfilled.match(result)) {
      navigate(consumePostAuthRedirect(result.payload.joinedProjectIds));
    }
  };

  return (
    <div className="auth-form">
      <h2>Create your account</h2>
      <p className="text-muted">Start organizing your team's projects in minutes.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="auth-form__fields">
        <Input
          label="Full name"
          placeholder="Jane Doe"
          error={errors.name?.message}
          {...register("name")}
        />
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
        <Input
          label="Confirm password"
          type="password"
          placeholder="••••••••"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />
        <Button type="submit" loading={status === "loading"} className="auth-form__submit">
          Sign up
        </Button>
      </form>

      <p className="auth-form__switch">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </div>
  );
};

export default SignUp;
