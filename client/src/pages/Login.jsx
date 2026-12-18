import StudyLensGlassAuth from "../components/auth/StudyLensGlassAuth";

const Login = () => {
  return (
    <StudyLensGlassAuth
      initialMode="signin"
      onSubmit={async (request) => {
        console.log("Authentication request:", request);

        // Baad mein yahan actual backend API connect karenge.
      }}
    />
  );
};

export default Login;