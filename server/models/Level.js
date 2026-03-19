const mongoose = require('mongoose');

const LevelSchema = new mongoose.Schema({
    levelNum: {
        type: Number,
        required: true
    },
    levelName: {
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true
    },
    task: {
        type: String,
        required: true
    },
    tag: {
        type: String
    }, // fun tags to add to the feel of it being a game
    image: {
        type: mongoose.Schema.Types.ObjectId, ref: "Image",
        default: null
    },
    charIcon: {
        type: mongoose.Schema.Types.ObjectId, ref: "Image",
        default: null
    },
    systemPrompt: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'SystemPrompt',
        default: null
    },
    folder: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Folder",
        default: null
    },
    active: {
        type: Boolean,
        default: true,
        required: true,
    },
}, { timestamps: true });

// Make (folder + levelNum) unique per folder
LevelSchema.index({ folder: 1, levelNum: 1 }, { unique: true });

module.exports = mongoose.model('Level', LevelSchema);