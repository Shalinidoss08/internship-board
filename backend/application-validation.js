
function validateApplication(body) {
  const errors = [];

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {
      errors: [{ field: 'body', message: 'Must be a JSON object' }]
    };
  }

  const value = {};

  // Applicant name
  if (
    typeof body.applicant_name !== 'string' ||
    body.applicant_name.trim().length < 2 ||
    body.applicant_name.trim().length > 100
  ) {
    errors.push({
      field: 'applicant_name',
      message: 'Name must contain 2 to 100 characters'
    });
  } else {
    value.applicant_name = body.applicant_name.trim();
  }

  // Email
  if (
    typeof body.email !== 'string' ||
    body.email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)
  ) {
    errors.push({
      field: 'email',
      message: 'Enter a valid email address'
    });
  } else {
    value.email = body.email.trim().toLowerCase();
  }

  // Phone
  if (
    typeof body.phone !== 'string' ||
    !/^\+?[0-9]{10,15}$/.test(body.phone.trim())
  ) {
    errors.push({
      field: 'phone',
      message: 'Enter a valid phone number'
    });
  } else {
    value.phone = body.phone.trim();
  }

  // Cover message
  if (
    typeof body.cover_message !== 'string' ||
    body.cover_message.trim().length < 10 ||
    body.cover_message.trim().length > 1000
  ) {
    errors.push({
      field: 'cover_message',
      message: 'Message must contain 10 to 1000 characters'
    });
  } else {
    value.cover_message = body.cover_message.trim();
  }

  return { errors, value };
}

module.exports = { validateApplication };
