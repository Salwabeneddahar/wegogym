const { Post, Reaction } = require('../models');
const { v4: uuidv4 } = require('uuid');
const { Op } = require('sequelize');

async function listPosts(req, res) {
  try {
    const { page = 1, limit = 20, q } = req.query;
    const where = { is_hidden: false };
    if (q) where.content = { [Op.like]: `%${q}%` };
    const posts = await Post.findAll({ where, order: [['created_at','DESC']], limit: parseInt(limit), offset: (parseInt(page)-1)*parseInt(limit) });
    res.json(posts);
  } catch (err) {
    console.error('listPosts error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function createPost(req, res) {
  try {
    const userId = req.userId;
    const payload = req.body || {};
    const id = payload.id || `pst-${uuidv4()}`;
    const post = await Post.create(Object.assign({ id, user_id: userId }, payload));
    res.status(201).json(post);
  } catch (err) {
    console.error('createPost error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function getPost(req, res) {
  try {
    const { id } = req.params;
    const post = await Post.findByPk(id);
    if (!post) return res.status(404).json({ error: 'Not found' });
    res.json(post);
  } catch (err) {
    console.error('getPost error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function updatePost(req, res) {
  try {
    const userId = req.userId;
    const { id } = req.params;
    const post = await Post.findByPk(id);
    if (!post) return res.status(404).json({ error: 'Not found' });
    if (post.user_id !== userId) return res.status(403).json({ error: 'Forbidden' });
    await post.update(req.body || {});
    res.json(post);
  } catch (err) {
    console.error('updatePost error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function deletePost(req, res) {
  try {
    const userId = req.userId;
    const { id } = req.params;
    const post = await Post.findByPk(id);
    if (!post) return res.status(404).json({ error: 'Not found' });
    if (post.user_id !== userId) return res.status(403).json({ error: 'Forbidden' });
    // soft delete by hiding
    post.is_hidden = true;
    await post.save();
    res.status(204).end();
  } catch (err) {
    console.error('deletePost error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function getReactions(req, res) {
  try {
    const { id: postId } = req.params;
    const list = await Reaction.findAll({ where: { post_id: postId } });
    res.json(list);
  } catch (err) {
    console.error('getReactions error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function toggleReaction(req, res) {
  try {
    const userId = req.userId;
    const { id: postId } = req.params;
    const { type = 'like' } = req.body || {};
    // if reaction exists by user for this post+type -> remove, else create
    const existing = await Reaction.findOne({ where: { post_id: postId, user_id: userId, type } });
    if (existing) {
      await existing.destroy();
      return res.json({ removed: true });
    }
    const r = await Reaction.create({ id: `r-${uuidv4()}`, post_id: postId, user_id: userId, type });
    res.status(201).json(r);
  } catch (err) {
    console.error('toggleReaction error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

module.exports = { listPosts, createPost, getPost, updatePost, deletePost, getReactions, toggleReaction };
