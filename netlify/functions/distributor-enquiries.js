'use strict';

const {
  getClientIp,
  handleDistributorEnquiry,
} = require('../../server/distributor-enquiries.cjs');

exports.handler = async function distributorEnquiries(event, context) {
  const result = await handleDistributorEnquiry({
    method: event.httpMethod,
    headers: event.headers,
    body: event.body,
    ip: getClientIp(
      event.headers,
      event.requestContext?.identity?.sourceIp || context?.ip,
    ),
  });
  return result;
};
