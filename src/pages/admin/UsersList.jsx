import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getErrorMessage } from "../../api/errorMessage";
import { useAuth } from "../../hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Users, Eye, Trash2, Shield, UserCog } from "lucide-react";

export default function UsersList() {
  const { getAllUsers, deleteUser, user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAllUsers();
      setUsers(data);
    } catch (error) {
      console.error("Failed to fetch users:", error);
      setError(getErrorMessage(error, "Failed to load users"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleDelete = async (userId) => {
    if (userId === currentUser?._id) {
      alert("You cannot delete your own account");
      return;
    }

    if (!confirm("Are you sure you want to delete this user? This action cannot be undone.")) {
      return;
    }

    try {
      await deleteUser(userId);
      // Refresh the list
      fetchUsers();
    } catch (error) {
      console.error("Failed to delete user:", error);
    }
  };

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case "admin":
        return "border-foreground bg-primary text-primary-foreground";
      case "author":
        return "border-foreground bg-tech text-tech-foreground";
      default:
        return "border-foreground bg-card text-foreground";
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="text-muted-foreground">Loading users...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card className="border-red-200 dark:border-red-800">
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <div className="text-red-600 dark:text-red-400 text-xl font-semibold">
                Error Loading Users
              </div>
              <p className="text-muted-foreground">{error}</p>
              <Button onClick={fetchUsers}>Try Again</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="poster-title flex items-center gap-3 text-4xl sm:text-5xl">
          <Users className="size-9 shrink-0" aria-hidden="true" />
          User Management
        </h1>
        <p className="text-muted-foreground">
          Manage user accounts and permissions ({users.length} total users)
        </p>
      </div>

      {/* Users Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {users.map((user) => (
          <Card key={user._id} className="min-w-0">
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <CardTitle className="flex flex-wrap items-center gap-2 text-lg break-words">
                    {user.name}
                    {user._id === currentUser?._id && (
                      <span className="rounded-full bg-work px-2 py-0.5 text-xs text-work-foreground">
                        You
                      </span>
                    )}
                  </CardTitle>
                  <CardDescription className="break-all">
                    {user.email}
                  </CardDescription>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span
                    className={`flex items-center gap-1 rounded-full border-2 px-2.5 py-0.5 text-xs font-semibold ${getRoleBadgeColor(user.role)}`}
                  >
                    <Shield className="h-3 w-3" />
                    {user.role}
                  </span>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {/* User Info */}
                <div className="text-sm space-y-1">
                  <p className="text-muted-foreground">
                    Joined: {new Date(user.createdAt).toLocaleDateString()}
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 pt-2">
                  <Button asChild variant="outline" size="sm" className="flex-1">
                    <Link to={`/admin/users/${user._id}`}>
                      <Eye className="mr-2 h-4 w-4" />
                      View
                    </Link>
                  </Button>

                  {user._id !== currentUser?._id && (
                    <Button
                      variant="destructive"
                      size="sm"
                      aria-label={`Delete ${user.name}`}
                      onClick={() => handleDelete(user._id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {users.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="h-16 w-16 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No users found</h3>
            <p className="text-muted-foreground text-center">
              There are no users in the system.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
