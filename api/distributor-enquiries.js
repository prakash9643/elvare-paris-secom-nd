'use strict';

const {
  getClientIp,
  handleDistributorEnquiry,
} = require('../server/distributor-enquiries.cjs');

module.exports = async function distributorEnquiries(req, res) {
  const result = await handleDistributorEnquiry({
    method: req.method,
    headers: req.headers,
    body: req.body,
    ip: getClientIp(req.headers),
  });
  res.status(result.statusCode);
  Object.entries(result.headers).forEach(([name, value]) => res.setHeader(name, value));
  res.send(result.body);
};
