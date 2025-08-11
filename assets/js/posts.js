// Post Creation and Feed Management
class PostManager {
    constructor() {
        this.api = null;
        this.posts = [];
        this.currentPage = 1;
        this.isLoading = false;
        this.hasMorePosts = true;
    }

    init(apiClient) {
        this.api = apiClient;
        this.initCreatePostForm();
        this.loadFeed();
    }

    initCreatePostForm() {
        const createPostForm = document.getElementById('create-post-form');
        const postContent = document.getElementById('post-content');
        const submitBtn = document.getElementById('submit-post');
        const charCount = document.getElementById('char-count');

        if (!createPostForm || !postContent || !submitBtn) {
            console.warn('Post creation form elements not found');
            return;
        }

        // Character counter
        postContent.addEventListener('input', () => {
            const length = postContent.value.length;
            if (charCount) {
                charCount.textContent = `${length}/2000`;
                charCount.className = length > 2000 ? 'text-red-400 text-sm' : 'text-gray-400 text-sm';
            }
            
            submitBtn.disabled = length === 0 || length > 2000;
        });

        // Form submission
        createPostForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.createPost();
        });

        // Auto-resize textarea
        postContent.addEventListener('input', () => {
            postContent.style.height = 'auto';
            postContent.style.height = postContent.scrollHeight + 'px';
        });
    }

    async createPost() {
        const postContent = document.getElementById('post-content');
        const submitBtn = document.getElementById('submit-post');
        const visibility = document.getElementById('post-visibility')?.value || 'public';
        
        if (!postContent.value.trim()) {
            this.showNotification('Vui lòng nhập nội dung bài viết', 'error');
            return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = 'Đang đăng...';

        try {
            const response = await this.api.request('/posts', {
                method: 'POST',
                body: JSON.stringify({
                    content: postContent.value.trim(),
                    visibility: visibility
                })
            });

            if (response.success) {
                // Reset form
                postContent.value = '';
                postContent.style.height = 'auto';
                document.getElementById('char-count').textContent = '0/2000';
                
                // Add new post to top of feed
                this.addPostToFeed(response.post, true);
                
                this.showNotification('Đã đăng bài thành công!', 'success');
            } else {
                throw new Error(response.error || 'Không thể đăng bài');
            }
        } catch (error) {
            console.error('Error creating post:', error);
            this.showNotification(error.message || 'Lỗi khi đăng bài', 'error');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Đăng bài';
        }
    }

    async loadFeed(page = 1) {
        if (this.isLoading || (!this.hasMorePosts && page > 1)) return;

        this.isLoading = true;
        const feedContainer = document.getElementById('posts-feed');
        
        if (page === 1) {
            feedContainer.innerHTML = '<div class="text-center py-4">Đang tải...</div>';
        }

        try {
            const response = await this.api.request(`/posts/feed?page=${page}&limit=10`);
            
            if (response.success) {
                const { posts, pagination } = response;
                
                if (page === 1) {
                    this.posts = posts;
                    feedContainer.innerHTML = '';
                } else {
                    this.posts.push(...posts);
                }

                posts.forEach(post => this.addPostToFeed(post));
                
                this.hasMorePosts = pagination.hasNext;
                this.currentPage = page;

                if (posts.length === 0 && page === 1) {
                    feedContainer.innerHTML = `
                        <div class="text-center py-12 text-gray-400">
                            <div class="text-6xl mb-4">🌌</div>
                            <h3 class="text-xl font-semibold mb-2">Chưa có bài viết nào</h3>
                            <p>Hãy là người đầu tiên chia sẻ khoảnh khắc của bạn!</p>
                        </div>
                    `;
                }
            }
        } catch (error) {
            console.error('Error loading feed:', error);
            feedContainer.innerHTML = `
                <div class="text-center py-8 text-red-400">
                    <p>Không thể tải bài viết. Vui lòng thử lại.</p>
                    <button onclick="postManager.loadFeed(1)" class="mt-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                        Thử lại
                    </button>
                </div>
            `;
        } finally {
            this.isLoading = false;
        }
    }

    addPostToFeed(post, prepend = false) {
        const feedContainer = document.getElementById('posts-feed');
        const postElement = this.createPostElement(post);
        
        if (prepend) {
            feedContainer.insertBefore(postElement, feedContainer.firstChild);
        } else {
            feedContainer.appendChild(postElement);
        }
    }

    createPostElement(post) {
        const postDiv = document.createElement('div');
        postDiv.className = 'bg-gray-800/50 backdrop-blur-lg rounded-xl p-6 mb-6 border border-gray-700/50';
        postDiv.dataset.postId = post._id;

        const timeAgo = this.getTimeAgo(post.createdAt);
        const isLiked = post.likes.some(like => like.user._id === this.getCurrentUserId());

        postDiv.innerHTML = `
            <!-- Post Header -->
            <div class="flex items-center justify-between mb-4">
                <div class="flex items-center gap-3">
                    <img src="${post.author.avatar || '/assets/images/default-avatar.png'}" 
                         alt="${post.author.firstName}" 
                         class="w-12 h-12 rounded-full object-cover border-2 border-blue-400/30">
                    <div>
                        <h3 class="font-semibold text-white">${post.author.firstName} ${post.author.lastName}</h3>
                        <p class="text-sm text-gray-400">${timeAgo}</p>
                    </div>
                </div>
                ${post.author._id === this.getCurrentUserId() ? `
                    <div class="relative">
                        <button class="post-menu-btn text-gray-400 hover:text-white p-2">
                            <i class="fas fa-ellipsis-h"></i>
                        </button>
                        <div class="post-menu hidden absolute right-0 top-full mt-2 bg-gray-700 rounded-lg py-2 min-w-[120px] z-10">
                            <button onclick="postManager.deletePost('${post._id}')" class="w-full px-4 py-2 text-left text-red-400 hover:bg-gray-600">
                                <i class="fas fa-trash mr-2"></i>Xóa
                            </button>
                        </div>
                    </div>
                ` : ''}
            </div>

            <!-- Post Content -->
            <div class="mb-4">
                <p class="text-gray-200 leading-relaxed">${this.formatPostContent(post.content)}</p>
            </div>

            <!-- Post Images -->
            ${post.images && post.images.length > 0 ? `
                <div class="mb-4 grid ${post.images.length === 1 ? 'grid-cols-1' : 'grid-cols-2'} gap-2 rounded-lg overflow-hidden">
                    ${post.images.map(img => `
                        <img src="${img.url}" alt="${img.alt || 'Post image'}" 
                             class="w-full h-64 object-cover hover:scale-105 transition-transform cursor-pointer"
                             onclick="postManager.openImageModal('${img.url}')">
                    `).join('')}
                </div>
            ` : ''}

            <!-- Post Actions -->
            <div class="flex items-center justify-between pt-4 border-t border-gray-700/50">
                <div class="flex items-center gap-6">
                    <button class="like-btn flex items-center gap-2 text-gray-400 hover:text-red-400 transition-colors ${isLiked ? 'text-red-400' : ''}" 
                            onclick="postManager.toggleLike('${post._id}', this)">
                        <i class="fas fa-heart"></i>
                        <span class="like-count">${post.likeCount || 0}</span>
                    </button>
                    <button class="comment-btn flex items-center gap-2 text-gray-400 hover:text-blue-400 transition-colors"
                            onclick="postManager.toggleComments('${post._id}')">
                        <i class="fas fa-comment"></i>
                        <span>${post.commentCount || 0}</span>
                    </button>
                    <button class="share-btn flex items-center gap-2 text-gray-400 hover:text-green-400 transition-colors"
                            onclick="postManager.sharePost('${post._id}')">
                        <i class="fas fa-share"></i>
                        <span>Chia sẻ</span>
                    </button>
                </div>
            </div>

            <!-- Comments Section -->
            <div class="comments-section hidden mt-4 pt-4 border-t border-gray-700/50">
                <div class="comments-list mb-4">
                    ${post.comments.map(comment => this.createCommentHTML(comment)).join('')}
                </div>
                <div class="add-comment flex gap-3">
                    <img src="${this.getCurrentUserAvatar()}" class="w-8 h-8 rounded-full">
                    <div class="flex-1">
                        <input type="text" placeholder="Viết bình luận..." 
                               class="w-full bg-gray-700/50 rounded-full px-4 py-2 text-white placeholder-gray-400 border border-gray-600/50 focus:border-blue-400 focus:outline-none"
                               onkeypress="if(event.key==='Enter') postManager.addComment('${post._id}', this)">
                    </div>
                </div>
            </div>
        `;

        // Add post menu toggle functionality
        const menuBtn = postDiv.querySelector('.post-menu-btn');
        const menu = postDiv.querySelector('.post-menu');
        if (menuBtn && menu) {
            menuBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                menu.classList.toggle('hidden');
            });
        }

        return postDiv;
    }

    createCommentHTML(comment) {
        const timeAgo = this.getTimeAgo(comment.createdAt);
        return `
            <div class="flex gap-3 mb-3">
                <img src="${comment.user.avatar || '/assets/images/default-avatar.png'}" 
                     class="w-8 h-8 rounded-full">
                <div class="flex-1">
                    <div class="bg-gray-700/30 rounded-lg px-3 py-2">
                        <h4 class="font-medium text-sm text-white">${comment.user.firstName} ${comment.user.lastName}</h4>
                        <p class="text-gray-200 text-sm">${comment.content}</p>
                    </div>
                    <p class="text-xs text-gray-400 mt-1 ml-3">${timeAgo}</p>
                </div>
            </div>
        `;
    }

    formatPostContent(content) {
        // Basic text formatting (you can expand this)
        return content
            .replace(/\n/g, '<br>')
            .replace(/#(\w+)/g, '<span class="text-blue-400">#$1</span>')
            .replace(/@(\w+)/g, '<span class="text-green-400">@$1</span>');
    }

    async toggleLike(postId, button) {
        try {
            const response = await this.api.request(`/posts/${postId}/like`, {
                method: 'POST'
            });

            if (response.success) {
                const likeCount = button.querySelector('.like-count');
                const icon = button.querySelector('i');
                
                likeCount.textContent = response.likeCount;
                
                if (response.liked) {
                    button.classList.add('text-red-400');
                    button.classList.remove('text-gray-400');
                    icon.classList.add('fas');
                    icon.classList.remove('far');
                } else {
                    button.classList.remove('text-red-400');
                    button.classList.add('text-gray-400');
                    icon.classList.remove('fas');
                    icon.classList.add('far');
                }
            }
        } catch (error) {
            console.error('Error toggling like:', error);
            this.showNotification('Không thể like bài viết', 'error');
        }
    }

    toggleComments(postId) {
        const post = document.querySelector(`[data-post-id="${postId}"]`);
        const commentsSection = post.querySelector('.comments-section');
        commentsSection.classList.toggle('hidden');
    }

    async addComment(postId, input) {
        const content = input.value.trim();
        if (!content) return;

        try {
            const response = await this.api.request(`/posts/${postId}/comment`, {
                method: 'POST',
                body: JSON.stringify({ content })
            });

            if (response.success) {
                const post = document.querySelector(`[data-post-id="${postId}"]`);
                const commentsList = post.querySelector('.comments-list');
                const commentBtn = post.querySelector('.comment-btn span');
                
                commentsList.innerHTML += this.createCommentHTML(response.comment);
                commentBtn.textContent = response.commentCount;
                input.value = '';
            }
        } catch (error) {
            console.error('Error adding comment:', error);
            this.showNotification('Không thể thêm bình luận', 'error');
        }
    }

    async deletePost(postId) {
        if (!confirm('Bạn có chắc chắn muốn xóa bài viết này?')) return;

        try {
            const response = await this.api.request(`/posts/${postId}`, {
                method: 'DELETE'
            });

            if (response.success) {
                const postElement = document.querySelector(`[data-post-id="${postId}"]`);
                postElement.remove();
                this.showNotification('Đã xóa bài viết', 'success');
            }
        } catch (error) {
            console.error('Error deleting post:', error);
            this.showNotification('Không thể xóa bài viết', 'error');
        }
    }

    sharePost(postId) {
        // Implement share functionality
        navigator.share({
            title: 'Cosmic Social Network',
            text: 'Xem bài viết này trên Cosmic!',
            url: `${window.location.origin}/posts/${postId}`
        }).catch(() => {
            // Fallback: copy to clipboard
            navigator.clipboard.writeText(`${window.location.origin}/posts/${postId}`);
            this.showNotification('Đã copy link bài viết', 'success');
        });
    }

    // Utility functions
    getTimeAgo(date) {
        const now = new Date();
        const posted = new Date(date);
        const diff = now - posted;
        
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);
        
        if (minutes < 1) return 'Vừa xong';
        if (minutes < 60) return `${minutes} phút trước`;
        if (hours < 24) return `${hours} giờ trước`;
        if (days < 7) return `${days} ngày trước`;
        
        return posted.toLocaleDateString('vi-VN');
    }

    getCurrentUserId() {
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        return user.id || user._id;
    }

    getCurrentUserAvatar() {
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        return user.avatar || '/assets/images/default-avatar.png';
    }

    showNotification(message, type = 'info') {
        // Implement notification system (can reuse from login.js)
        console.log(`${type.toUpperCase()}: ${message}`);
    }

    // Load more posts when scrolling
    initInfiniteScroll() {
        window.addEventListener('scroll', () => {
            if ((window.innerHeight + window.scrollY) >= document.body.offsetHeight - 1000) {
                if (this.hasMorePosts && !this.isLoading) {
                    this.loadFeed(this.currentPage + 1);
                }
            }
        });
    }
}

// Global instance
window.postManager = new PostManager();
