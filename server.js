const express = require('express');
const mongoose = require('mongoose');
const shortid = require('shortid');
const Url = require('./models/Url');

const app = express();

// Middleware to parse JSON
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend files
app.use(express.static('public'));

// Database Connection
// Use local MongoDB by default, but you can change this to a MongoDB Atlas URI if needed
const DB_URI = 'mongodb://localhost:27017/urlshortner';

mongoose.connect(DB_URI)
  .then(() => console.log('Connected to MongoDB...'))
  .catch(err => console.error('Could not connect to MongoDB:', err));

// Route to create a short URL
app.post('/api/shorten', async (req, res) => {
  const { originalUrl } = req.body;
  const baseUrl = 'http://localhost:5000';

  // Check if original URL is valid (simple check)
  if (!isValidUrl(originalUrl)) {
    return res.status(401).json('Invalid Original URL');
  }

  // Create url code
  const urlCode = shortid.generate();

  try {
    // Check if the original URL is already in the database
    let url = await Url.findOne({ originalUrl });

    if (url) {
      res.json(url);
    } else {
      // Create new short URL
      const shortUrl = `${baseUrl}/${urlCode}`;

      url = new Url({
        originalUrl,
        shortUrl,
        urlCode,
        date: new Date()
      });

      await url.save();
      res.json(url);
    }
  } catch (err) {
    console.error(err);
    res.status(500).json('Server error');
  }
});

// Route to redirect short URL to original URL
app.get('/:code', async (req, res) => {
  try {
    const url = await Url.findOne({ urlCode: req.params.code });

    if (url) {
      return res.redirect(url.originalUrl);
    } else {
      return res.status(404).json('No URL found');
    }
  } catch (err) {
    console.error(err);
    res.status(500).json('Server error');
  }
});

// Simple URL validation function
function isValidUrl(string) {
  try {
    new URL(string);
    return true;
  } catch (err) {
    return false;
  }
}

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
