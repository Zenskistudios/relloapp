// What each list of posts showed when it was last left, so that going back from
// a post returns to the same place.
export const remembered = new Map()

// A deleted post must not come back when a remembered list is shown again.
export function forgetPost(id) {
  for (const [key, list] of remembered) {
    remembered.set(key, { ...list, posts: list.posts.filter((post) => post.id !== id) })
  }
}
