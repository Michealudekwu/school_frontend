// ============================================
// Forum Thread Page (Q&A question + answers)
// ============================================

import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { forumApi } from '@/api/client';
import type { ForumPost, ForumReply } from '@/types';

import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';

import {
  ChevronLeft,
  MessageCircle,
  Calendar,
  User,
  BookOpen,
  Send,
} from 'lucide-react';
import { toast } from 'sonner';

const ForumThreadPage: React.FC = () => {
  const { courseId, postId } = useParams<{ courseId: string; postId: string }>();
  const [post, setPost] = useState<ForumPost | null>(null);
  const [replies, setReplies] = useState<ForumReply[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [newReply, setNewReply] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (courseId && postId) {
      loadThread();
    }
  }, [courseId, postId]);

  const loadThread = async () => {
    if (!courseId || !postId) return;
    setIsLoading(true);
    try {
      const [postData, repliesData] = await Promise.all([
        forumApi.getQuestion(parseInt(courseId, 10), parseInt(postId, 10)),
        forumApi.getAnswers(parseInt(postId, 10)),
      ]);
      setPost(postData);
      setReplies(repliesData);
    } catch (error) {
      console.error('Failed to load thread:', error);
      toast.error('Failed to load discussion');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitReply = async () => {
    if (!newReply.trim() || !postId) return;

    setIsSubmitting(true);
    try {
      await forumApi.createAnswer(parseInt(postId, 10), { answer: newReply });
      toast.success('Reply posted!');
      setNewReply('');
      loadThread();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to post reply';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getInitials = (firstName: string, lastName: string, username: string): string => {
    if (firstName && lastName) {
      return `${firstName[0]}${lastName[0]}`.toUpperCase();
    }
    return username.slice(0, 2).toUpperCase();
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-48" />
        <Skeleton className="h-32" />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="text-center py-16">
        <MessageCircle className="w-16 h-16 mx-auto text-slate-300 mb-4" />
        <h3 className="text-lg font-medium text-slate-900">Post not found</h3>
        <Link to="/forum">
          <Button variant="outline" className="mt-4">
            <ChevronLeft className="w-4 h-4 mr-2" />
            Back to Forum
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link to="/forum">
        <Button variant="ghost">
          <ChevronLeft className="w-4 h-4 mr-2" />
          Back to Forum
        </Button>
      </Link>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-start gap-4">
            <Avatar className="w-12 h-12">
              <AvatarFallback className="bg-primary/10 text-primary text-lg">
                {getInitials(post.user.first_name, post.user.last_name, post.user.username)}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1">
              <h1 className="text-xl font-bold text-slate-900">{post.title}</h1>

              <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-slate-500">
                <div className="flex items-center gap-1">
                  <User className="w-4 h-4" />
                  <span className="font-medium">{post.user.username}</span>
                </div>
                <div className="flex items-center gap-1">
                  <BookOpen className="w-4 h-4" />
                  <span>{post.course.title}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  <span>{formatDate(post.created_at)}</span>
                </div>
              </div>
            </div>
          </div>
        </CardHeader>

        <Separator />

        <CardContent className="pt-6">
          <p className="text-slate-700 whitespace-pre-wrap">{post.body}</p>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <MessageCircle className="w-5 h-5" />
          Replies ({replies.length})
        </h2>

        {replies.length > 0 ? (
          <div className="space-y-4">
            {replies.map((reply) => (
              <Card key={reply.id} className="ml-0 md:ml-8">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-3">
                    <Avatar className="w-8 h-8">
                      <AvatarFallback className="bg-slate-100 text-slate-600 text-sm">
                        {getInitials(
                          reply.user.first_name,
                          reply.user.last_name,
                          reply.user.username
                        )}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-sm">{reply.user.username}</p>
                      <p className="text-xs text-slate-500">{formatDate(reply.created_at)}</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-slate-700 whitespace-pre-wrap">{reply.answer}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="ml-0 md:ml-8">
            <CardContent className="py-8 text-center">
              <MessageCircle className="w-12 h-12 mx-auto text-slate-300 mb-4" />
              <p className="text-slate-500">No replies yet</p>
              <p className="text-sm text-slate-400">Be the first to respond!</p>
            </CardContent>
          </Card>
        )}
      </div>

      <Card className="ml-0 md:ml-8">
        <CardHeader>
          <h3 className="font-semibold">Post a Reply</h3>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            placeholder="Write your reply..."
            value={newReply}
            onChange={(e) => setNewReply(e.target.value)}
            rows={4}
          />
          <div className="flex justify-end">
            <Button onClick={handleSubmitReply} disabled={!newReply.trim() || isSubmitting}>
              {isSubmitting ? (
                'Posting...'
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Post Reply
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ForumThreadPage;
