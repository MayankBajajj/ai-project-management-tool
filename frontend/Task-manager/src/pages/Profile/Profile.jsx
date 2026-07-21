import { useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useDispatch } from "react-redux";
import { Camera } from "lucide-react";
import usePageTitle from "../../hooks/usePageTitle";
import useAuth from "../../hooks/useAuth";
import Card from "../../components/Card/Card";
import Input from "../../components/Input/Input";
import Button from "../../components/Button/Button";
import Avatar from "../../components/Avatar/Avatar";
import { profileSchema } from "../../schemas/profileSchemas";
import { updateProfileThunk, uploadAvatarThunk } from "../../store/slices/authSlice";
import "./Profile.css";

const Profile = () => {
  usePageTitle("Profile");
  const dispatch = useDispatch();
  const { user } = useAuth();
  const fileInputRef = useRef(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    // Seeded once from the store on mount — NOT kept in sync via a reactive effect,
    // which would blow away in-progress edits any time `user` changes for any reason
    // (the same bug class fixed in TaskModal). Resynced explicitly after a save below.
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user.name, email: user.email, password: "" },
  });

  const onSubmit = async (data) => {
    const payload = { name: data.name, email: data.email };
    if (data.password) payload.password = data.password;
    const result = await dispatch(updateProfileThunk(payload));
    if (updateProfileThunk.fulfilled.match(result)) {
      reset({ name: result.payload.name, email: result.payload.email, password: "" });
    }
  };

  const handleAvatarChange = (event) => {
    const file = event.target.files?.[0];
    if (file) dispatch(uploadAvatarThunk(file));
  };

  return (
    <div className="profile-page">
      <Card className="profile-page__avatar-card">
        <div className="profile-page__avatar-wrap">
          <Avatar name={user?.name} src={user?.avatarUrl} size={72} />
          <button
            type="button"
            className="profile-page__avatar-edit"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Change avatar"
          >
            <Camera size={14} />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/jpg"
            hidden
            onChange={handleAvatarChange}
          />
        </div>
        <div>
          <h3>{user?.name}</h3>
          <p className="text-muted">{user?.email}</p>
        </div>
      </Card>

      <Card as="form" onSubmit={handleSubmit(onSubmit)} className="profile-page__form">
        <h3>Account details</h3>
        <Input label="Full name" error={errors.name?.message} {...register("name")} />
        <Input label="Email" type="email" error={errors.email?.message} {...register("email")} />
        <Input
          label="New password"
          type="password"
          placeholder="Leave blank to keep current password"
          error={errors.password?.message}
          {...register("password")}
        />
        <Button type="submit" loading={isSubmitting}>
          Save changes
        </Button>
      </Card>
    </div>
  );
};

export default Profile;
