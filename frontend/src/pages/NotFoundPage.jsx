import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Home, ArrowLeft, Search } from "lucide-react";
import Button from "../components/ui/Button";

function NotFoundPage() {
  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden px-4">
      {/* Decorative background */}
      <div className="pointer-events-none fixed inset-0 z-0" aria-hidden="true">
        <div className="absolute top-20 right-1/4 h-[300px] w-[300px] rounded-full bg-primary-100/50 blur-[80px]" />
        <div className="absolute bottom-20 left-1/4 h-[200px] w-[200px] rounded-full bg-accent-400/10 blur-[60px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 max-w-lg w-full text-center"
      >
        {/* 404 number */}
        <motion.p
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.1 }}
          className="text-8xl font-black text-gradient"
        >
          404
        </motion.p>

        <h1 className="mt-4 text-2xl font-extrabold text-text-primary">
          Page not found
        </h1>
        <p className="mt-3 text-sm text-text-secondary leading-relaxed max-w-sm mx-auto">
          The page you're looking for doesn't exist or has been moved.
          Let's get you back on track.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link to="/">
            <Button className="gap-2 px-6 py-3 shadow-md">
              <Home size={16} />
              Go Home
            </Button>
          </Link>
          <Link to="/dashboard">
            <Button variant="secondary" className="gap-2 px-6 py-3">
              <ArrowLeft size={16} />
              Dashboard
            </Button>
          </Link>
        </div>
      </motion.div>
    </div>
  );
}

export default NotFoundPage;
