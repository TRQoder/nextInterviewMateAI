import mongoose from "mongoose";
const schema = new mongoose.Schema({
  _id: String,
  value: String,
  expires: { type: Date, expires: 0 },
});
const Entry =
  mongoose.models.CacheEntry || mongoose.model("CacheEntry", schema);
export default {
  async get(key) {
    return (
      await Entry.findOne({ _id: key, expires: { $gt: new Date() } }).lean()
    )?.value;
  },
  set(key, value, mode, seconds = 600) {
    return Entry.updateOne(
      { _id: key },
      { value, expires: new Date(Date.now() + seconds * 1000) },
      { upsert: true },
    );
  },
  del(key) {
    return Entry.deleteOne({ _id: key });
  },
};
