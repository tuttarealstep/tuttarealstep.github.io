const fetchPosts = () =>
  queryCollection('blog').select('path', 'title', 'date', 'minutes', 'interactive').order('date', 'DESC').all()

export type BlogPost = Awaited<ReturnType<typeof fetchPosts>>[number]

export function useBlogPosts() {
  return useAsyncData('posts', fetchPosts)
}
