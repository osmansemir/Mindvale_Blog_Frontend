import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getErrorMessage } from "../../api/errorMessage";
import { useAuth } from "../../hooks/useAuth";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Users, Eye, Trash2, Shield, Search } from "lucide-react";
import { Input } from "../../components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";

export default function UsersList() {
  const { getAllUsers, deleteUser, user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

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

  const needle = query.trim().toLowerCase();
  const shownUsers = users.filter(
    (user) =>
      (roleFilter === "all" || user.role === roleFilter) &&
      (!needle ||
        user.name?.toLowerCase().includes(needle) ||
        user.email?.toLowerCase().includes(needle)),
  );

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-8 sm:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="poster-title flex items-center gap-3 text-4xl sm:text-5xl">
            <Users className="size-9 shrink-0" aria-hidden="true" />
            User Management
          </h1>
          <p className="mt-2 text-muted-foreground">
            Manage user accounts and permissions ({users.length} total users)
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <div className="relative sm:w-64">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              aria-label="Search by name or email"
              placeholder="Search by name or email"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="rounded-full pl-9"
            />
          </div>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger aria-label="Role" className="w-full sm:w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All roles</SelectItem>
              <SelectItem value="admin">Admins</SelectItem>
              <SelectItem value="author">Authors</SelectItem>
              <SelectItem value="user">Readers</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* One row per person: a table on wide screens, stacked on phones */}
      {shownUsers.length > 0 && (
        <div className="border-2 border-foreground bg-card dark:border-border">
          <div
            aria-hidden="true"
            className="hidden grid-cols-[2fr_3fr_7rem_7rem_11rem] gap-4 border-b-2 border-foreground px-4 py-3 text-xs font-bold md:grid dark:border-border"
          >
            <span>Name</span>
            <span>Email</span>
            <span>Role</span>
            <span>Joined</span>
            <span className="text-right">Actions</span>
          </div>
          <ul>
            {shownUsers.map((user) => (
              <li
                key={user._id}
                className="flex min-w-0 flex-col gap-2 border-b-2 border-foreground px-4 py-3 last:border-b-0 md:grid md:grid-cols-[2fr_3fr_7rem_7rem_11rem] md:items-center md:gap-4 dark:border-border"
              >
                <span className="flex min-w-0 flex-wrap items-center gap-2 font-semibold break-words">
                  {user.name}
                  {user._id === currentUser?._id && (
                    <span className="rounded-full bg-work px-2 py-0.5 text-xs text-work-foreground">
                      You
                    </span>
                  )}
                </span>
                <span className="min-w-0 text-sm break-all text-muted-foreground">
                  {user.email}
                </span>
                <span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border-2 px-2.5 py-0.5 text-xs font-semibold ${getRoleBadgeColor(user.role)}`}
                  >
                    <Shield className="h-3 w-3" aria-hidden="true" />
                    {user.role}
                  </span>
                </span>
                <span className="text-sm text-muted-foreground">
                  <span className="md:sr-only">Joined: </span>
                  {new Date(user.createdAt).toLocaleDateString()}
                </span>
                <span className="flex gap-2 md:justify-end">
                  <Button asChild variant="outline" size="sm">
                    <Link to={`/admin/users/${user._id}`}>
                      <Eye className="h-4 w-4" aria-hidden="true" />
                      View
                    </Link>
                  </Button>
                  {user._id !== currentUser?._id && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="text-destructive"
                      aria-label={`Delete ${user.name}`}
                      onClick={() => handleDelete(user._id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {shownUsers.length === 0 && (
        <div className="flex flex-col items-center gap-2 border-2 border-foreground bg-card py-12 text-center dark:border-border">
          <h3 className="poster-title text-2xl">No users found</h3>
          <p className="text-muted-foreground">
            {users.length === 0
              ? "There are no users in the system."
              : "Nobody matches this search and role."}
          </p>
        </div>
      )}
    </main>
  );
}
