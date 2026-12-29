import { Schema, model, models, type InferSchemaType, type Model } from 'mongoose';
import { ROLES } from '../constants';
import { modelOptions, ttlIndex } from './fields';

const schema = new Schema({
  role: { type: String, enum: ROLES, required: true },
  email: { type: String, lowercase: true, unique: true, sparse: true, maxlength: 254 },
  name: { type: String, required: true, maxlength: 120 },
  expiresAt: { type: Date, default: undefined },
  settings: {
    jobKeywords: { type: [String], default: [] },
    groundingEnabled: { type: Boolean, default: true },
    aiDailyLimit: { type: Number, default: 18, min: 0 },
  },
  cvSnapshot: { type: Schema.Types.Mixed, default: undefined },
  remoteReport: { type: Schema.Types.Mixed, default: undefined },
  gmail: {
    refreshTokenEnc: { type: String, default: null },
    connectedAt: { type: Date, default: null },
    lastSyncAt: { type: Date, default: null },
    syncLeaseUntil: { type: Date, default: undefined },
  },
  demoAiUsed: { type: Number, default: 0, min: 0 },
}, modelOptions);
ttlIndex(schema);
schema.index({ role: 1 });
export type UserDocument = InferSchemaType<typeof schema>;
export const User: Model<UserDocument> = (models.User as Model<UserDocument> | undefined) ?? model('User', schema);
