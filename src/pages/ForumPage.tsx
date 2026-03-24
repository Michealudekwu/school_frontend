// ============================================
// Discussion Forum (course Q&A — backend `question_forum`)
// ============================================

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { forumApi, courseApi, departmentApi, levelApi } from '@/api/client';
import type { ForumPost, Course, Department, Level } from '@/types';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

import {
  MessageSquare,
  Plus,
  Search,
  User,
  Calendar,
  MessageCircle,
  ChevronRight,
  BookOpen,
  Building2,
  Layers,
} from 'lucide-react';
import { toast } from 'sonner';

const ForumPage: React.FC = () => {
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedLevel, setSelectedLevel] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const [newPost, setNewPost] = useState({
    title: '',
    body: '',
  });

  useEffect(() => {
    const boot = async () => {
      setIsLoading(true);
      try {
        const [depts, lvls] = await Promise.all([departmentApi.getAll(), levelApi.getAll()]);
        setDepartments(depts);
        setLevels(lvls);
        if (depts.length > 0) setSelectedDepartment(depts[0].id.toString());
        if (lvls.length > 0) setSelectedLevel(lvls[0].id.toString());
      } catch (e) {
        console.error(e);
        toast.error('Failed to load filters');
      } finally {
        setIsLoading(false);
      }
    };
    boot();
  }, []);

  useEffect(() => {
    if (!selectedLevel || !selectedDepartment) return;
    const loadCourses = async () => {
      try {
        const list = await courseApi.getByLevelAndDepartment(
          parseInt(selectedLevel, 10),
          parseInt(selectedDepartment, 10)
        );
        setCourses(list);
        if (list.length > 0) setSelectedCourse(list[0].id.toString());
        else setSelectedCourse('');
      } catch (e) {
        console.error(e);
        toast.error('Failed to load courses');
      }
    };
    loadCourses();
  }, [selectedLevel, selectedDepartment]);

  useEffect(() => {
    if (!selectedCourse) {
      setPosts([]);
      return;
    }
    const loadPosts = async () => {
      setIsLoading(true);
      try {
        const data = await forumApi.getQuestions(parseInt(selectedCourse, 10));
        setPosts(data);
      } catch (e) {
        console.error(e);
        toast.error('Failed to load forum questions');
      } finally {
        setIsLoading(false);
      }
    };
    loadPosts();
  }, [selectedCourse]);

  const handleCreatePost = async () => {
    if (!selectedCourse) return;
    try {
      await forumApi.createQuestion(parseInt(selectedCourse, 10), {
        title: newPost.title,
        body: newPost.body,
      });
      toast.success('Post created successfully!');
      setIsCreateModalOpen(false);
      setNewPost({ title: '', body: '' });
      const data = await forumApi.getQuestions(parseInt(selectedCourse, 10));
      setPosts(data);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to create post';
      toast.error(message);
    }
  };

  const filteredPosts = posts.filter(
    (post) =>
      post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.body.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getInitials = (firstName: string, lastName: string, username: string): string => {
    if (firstName && lastName) {
      return `${firstName[0]}${lastName[0]}`.toUpperCase();
    }
    return username.slice(0, 2).toUpperCase();
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Discussion Forum</h1>
          <p className="text-slate-500 mt-1">Course Q&amp;A synced with the Django API</p>
        </div>

        <Button onClick={() => setIsCreateModalOpen(true)} disabled={!selectedCourse}>
          <Plus className="w-4 h-4 mr-2" />
          New Post
        </Button>
      </div>

      <Card>
        <CardContent className="p-4 flex flex-col md:flex-row gap-4 flex-wrap">
          <div className="flex items-center gap-2 min-w-[200px]">
            <Layers className="w-4 h-4 text-slate-400" />
            <Select value={selectedLevel} onValueChange={setSelectedLevel}>
              <SelectTrigger>
                <SelectValue placeholder="Level" />
              </SelectTrigger>
              <SelectContent>
                {levels.map((l) => (
                  <SelectItem key={l.id} value={l.id.toString()}>
                    {l.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2 min-w-[200px]">
            <Building2 className="w-4 h-4 text-slate-400" />
            <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
              <SelectTrigger>
                <SelectValue placeholder="Department" />
              </SelectTrigger>
              <SelectContent>
                {departments.map((d) => (
                  <SelectItem key={d.id} value={d.id.toString()}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2 min-w-[220px] flex-1">
            <BookOpen className="w-4 h-4 text-slate-400" />
            <Select value={selectedCourse} onValueChange={setSelectedCourse}>
              <SelectTrigger>
                <SelectValue placeholder="Course" />
              </SelectTrigger>
              <SelectContent>
                {courses.map((c) => (
                  <SelectItem key={c.id} value={c.id.toString()}>
                    {c.code} — {c.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Search discussions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      ) : !selectedCourse ? (
        <div className="text-center py-16 text-slate-500">Select a course to view discussions.</div>
      ) : filteredPosts.length > 0 ? (
        <div className="space-y-4">
          {filteredPosts.map((post) => (
            <Link key={post.id} to={`/forum/${selectedCourse}/${post.id}`}>
              <Card className="cursor-pointer hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <Avatar className="w-10 h-10">
                      <AvatarFallback className="bg-primary/10 text-primary">
                        {getInitials(
                          post.user.first_name,
                          post.user.last_name,
                          post.user.username
                        )}
                      </AvatarFallback>
                    </Avatar>

                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-lg text-slate-900 line-clamp-1">{post.title}</h3>
                      <p className="text-slate-600 line-clamp-2 mt-1">{post.body}</p>

                      <div className="flex items-center gap-4 mt-3 text-sm text-slate-500 flex-wrap">
                        <div className="flex items-center gap-1">
                          <User className="w-4 h-4" />
                          <span>{post.user.username}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <BookOpen className="w-4 h-4" />
                          <span>{post.course.title}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          <span>{formatDate(post.created_at)}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <MessageCircle className="w-4 h-4" />
                          <span>Thread</span>
                        </div>
                      </div>
                    </div>

                    <ChevronRight className="w-5 h-5 text-slate-400 flex-shrink-0" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-16">
          <MessageSquare className="w-16 h-16 mx-auto text-slate-300 mb-4" />
          <h3 className="text-lg font-medium text-slate-900">No posts yet</h3>
          <p className="text-slate-500 mt-1">
            {searchQuery ? 'No posts match your search' : 'Be the first to start a discussion!'}
          </p>
          {!searchQuery && (
            <Button onClick={() => setIsCreateModalOpen(true)} className="mt-4">
              <Plus className="w-4 h-4 mr-2" />
              Create Post
            </Button>
          )}
        </div>
      )}

      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create New Post</DialogTitle>
            <DialogDescription>Ask a question for the selected course.</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="post-title">Title *</Label>
              <Input
                id="post-title"
                placeholder="What's your question or topic?"
                value={newPost.title}
                onChange={(e) => setNewPost({ ...newPost, title: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="post-body">Content *</Label>
              <Textarea
                id="post-body"
                placeholder="Describe your question in detail..."
                value={newPost.body}
                onChange={(e) => setNewPost({ ...newPost, body: e.target.value })}
                rows={5}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreatePost} disabled={!newPost.title || !newPost.body || !selectedCourse}>
              Post Discussion
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ForumPage;
