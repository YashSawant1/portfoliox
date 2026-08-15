import {
  ArrowLeft,
} from "lucide-react";

import {
  Link,
} from "react-router-dom";


function NotFound() {
  return (
    <div className="not-found-page">

      <div className="not-found-content">

        <div className="not-found-code">
          404
        </div>

        <h1>
          Page not found
        </h1>

        <p>
          The page you're looking
          for doesn't exist or has
          been moved.
        </p>

        <Link
          to="/"
          className="btn btn-primary"
        >
          <ArrowLeft size={17} />
          Back to dashboard
        </Link>

      </div>

    </div>
  );
}


export default NotFound;