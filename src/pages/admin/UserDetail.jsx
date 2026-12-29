import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { getErrorMessage } from "../../api/errorMessage";
import { useAuth } from "../../hooks/useAuth";
import { useArticles } from "../../hooks/useArticles";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import {
  ArrowLeft,
  User,
  Mail,
  Shield,
  Calendar,
  FileText,
  UserCog,
  Trash2,
} from "lucide-react";
import RoleAssignmentDialog from "../../components/admin/RoleAssignmentDialog";
import StatusBadge from "../../components/article/StatusBadge";

export default function UserDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getUserById, deleteUser, user: currentUser } = useAuth();
  const { getUserArticles } = useArticles();
  const [user, setUser] = useState(null);
  const [userArticles, setUserArticles] = useState([]);
  const [articlesError, setArticlesError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchUserArticles = async () => {
    try {
      setUserArticles(await getUserArticles(id));
      setArticlesError(null);
    } catch (error) {
      console.error("Failed to fetch user articles:", error);
      setArticlesError(getErrorMessage(error));
    }
  };

  const fetchUserData = async () => {
    setLoading(true);
    setError(null);
    try {
      const userData = await getUserById(id);
      setUser(userData);

      // Fetch user's articles if they are an author/admin
      if (userData.role === "author" || userData.role === "admin") {
        await fetchUserArticles();
      }
    } catch (error) {
      console.error("Failed to fetch user:", error);
      setError(getErrorMessage(error, "Failed to load user"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUserData();
  }, [id]);

  const handleDelete = async () => {
    if (user._id === currentUser?._id) {
      alert("You cannot delete your own account");
      return;
    }

    if (!confirm(`Are you sure you want to delete ${user.name}? This action cannot be undone.`)) {
      return;
    }

    try {
      await deleteUser(user._id);
      alert("User deleted successfully");
      navigate("/admin/users");
    } catch (error) {
      console.error("Failed to delete user:", error);
    }
  };

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case "admin":
        return "border-2 border-foreground bg-primary text-primary-foreground";
      case "author":
        return "border-2 border-foreground bg-tech text-tech-foreground";
      default:
        return "border-2 border-foreground bg-card text-foreground";
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="text-muted-foreground">Loading user details...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card className="border-red-200 dark:border-red-800">
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <div className="text-red-600 dark:text-red-400 text-xl font-semibold">
                Error Loading User
              </div>
              <p className="text-muted-foreground">{error || "User not found"}</p>
              <Button onClick={() => navigate("/admin/users")}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Users
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 px-5 py-8 sm:px-8">
      {/* Header with Back Button */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => navigate("/admin/users")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Users
        </Button>
        {user._id !== currentUser?._id && (
          <div className="flex gap-2">
            <RoleAssignmentDialog
              user={user}
              onSuccess={fetchUserData}
            />
            <Button variant="destructive" onClick={handleDelete}>
              <Trash2 className="mr-2 h-4 w-4" />
              Delete User
            </Button>
          </div>
        )}
      </div>

      {/* User Information Card */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="poster-title flex flex-wrap items-center gap-2 text-3xl break-words">
                <User className="h-6 w-6" />
                {user.name}
                {user._id === currentUser?._id && (
                  <span className="rounded-full bg-work px-3 py-1 text-sm text-work-foreground">
                    You
                  </span>
                )}
              </CardTitle>
              <CardDescription className="text-base mt-2">
                User Details and Activity
              </CardDescription>
            </div>
            <span
              className={`flex items-center gap-1 rounded-full px-3 py-1 text-sm font-semibold ${getRoleBadgeColor(user.role)}`}
            >
              <Shield className="h-4 w-4" />
              {user.role.toUpperCase()}
            </span>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Contact Information */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">Contact Information</h3>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span className="break-all">{user.email}</span>
                </div>
              </div>
            </div>

            {/* Account Information */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">Account Information</h3>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Joined</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(user.createdAt).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </p>
                  </div>
                </div>
                {user.updatedAt && (
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Last Updated</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(user.updatedAt).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* User's Articles (if author/admin) */}
      {(user.role === "author" || user.role === "admin") && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Articles
            </CardTitle>
            <CardDescription>
              Articles created by this user
            </CardDescription>
          </CardHeader>
          <CardContent>
            {articlesError ? (
              <div className="text-center py-8 space-y-4">
                <div className="text-muted-foreground">
                  <p>The articles couldn't be loaded</p>
                  <p className="text-sm">{articlesError}</p>
                </div>
                <Button variant="outline" onClick={fetchUserArticles}>
                  Try Again
                </Button>
              </div>
            ) : userArticles.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No articles found</p>
              </div>
            ) : (
              <div className="space-y-3">
                {userArticles.map((article) => (
                  <div
                    key={article._id}
                    className="flex items-center justify-between gap-3 p-3 border rounded-md"
                  >
                    <div className="min-w-0 break-words">
                      <Link
                        to={`/articles/${article.slug}`}
                        className="font-medium hover:underline"
                      >
                        {article.title}
                      </Link>
                      <p className="text-sm text-muted-foreground">
                        {new Date(article.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <StatusBadge status={article.status} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
