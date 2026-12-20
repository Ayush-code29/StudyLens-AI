
import { assetService } from "../services/asset.service.js";
import { jsonSafe } from "../utils/json-safe.js";

export const createYoutubeAsset = async (req, res) => {
  const asset = await assetService.createYoutube(
    req.auth.userId,
    req.body.url
  );

  res.status(202).json({
    success: true,
    message: "Lecture added to processing queue.",
    data: jsonSafe(asset),
  });
};

export const uploadPdf = async (req, res) => {
  const asset = await assetService.uploadPdf(
    req.auth.userId,
    req.file
  );

  res.status(202).json({
    success: true,
    message: "PDF uploaded and added to processing queue.",
    data: jsonSafe(asset),
  });
};

export const listAssets = async (req, res) => {
  const assets = await assetService.listAssets(
    req.auth.userId,
    req.query.type
  );

  res.status(200).json({
    success: true,
    data: jsonSafe(assets),
  });
};

export const getAsset = async (req, res) => {
  const asset = await assetService.getAsset(
    req.auth.userId,
    req.params.assetId
  );

  res.status(200).json({
    success: true,
    data: jsonSafe(asset),
  });
};

export const deleteAsset = async (req, res) => {
  const result = await assetService.deleteAsset(
    req.auth.userId,
    req.params.assetId
  );

  res.status(200).json({
    success: true,
    ...result,
  });
};
