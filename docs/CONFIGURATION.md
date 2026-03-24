# Document Translator - Configuration Guide

This document provides comprehensive information about configuring the Document Translator application for both development and production environments.

## Table of Contents

- [Quick Start](#quick-start)
- [Backend Configuration](#backend-configuration)
- [Frontend Configuration](#frontend-configuration)
- [AWS Configuration](#aws-configuration)
- [Production Deployment](#production-deployment)
- [Troubleshooting](#troubleshooting)

## Quick Start

### Development Setup

1. Copy the example environment files:
   ```bash
   # Backend
   cp packages/backend/.env.example packages/backend/.env
   
   # Frontend
   cp packages/frontend/.env.example packages/frontend/.env
   ```

2. Configure your AWS credentials in `packages/backend/.env`

3. Start the development servers:
   ```bash
   npm run dev
   ```

### Production Setup

1. Copy the production example files:
   ```bash
   cp packages/backend/.env.production.example packages/backend/.env.production
   cp packages/frontend/.env.production.example packages/frontend/.env.production
   ```

2. Configure all required values for production

3. Build and deploy:
   ```bash
   npm run build
   ```

## Backend Configuration

### Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `NODE_ENV` | No | `development` | Environment: `development`, `production`, or `test` |
| `PORT` | No | `3001` | Server port |
| `HOST` | No | `0.0.0.0` | Server host binding |
| `CORS_ORIGINS` | No | `http://localhost:5173` | Comma-separated allowed origins |

### AWS Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `AWS_ACCESS_KEY_ID` | Yes* | - | AWS IAM access key |
| `AWS_SECRET_ACCESS_KEY` | Yes* | - | AWS IAM secret key |
| `AWS_REGION` | No | `us-east-1` | AWS region for Bedrock |
| `AWS_SESSION_TOKEN` | No | - | Session token for temporary credentials |

*Required for translation features

### File Upload Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `MAX_FILE_SIZE` | No | `10485760` | Max file size in bytes (10MB) |
| `UPLOAD_DIR` | No | `./uploads` | Temporary upload directory |
| `ALLOWED_FORMATS` | No | `.pdf,.docx,.txt,.rtf` | Allowed file extensions |
| `TEMP_FILE_RETENTION_MS` | No | `1800000` | Temp file retention (30 min) |

### Logging Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `LOG_LEVEL` | No | `info` | Log level: `debug`, `info`, `warn`, `error` |
| `LOG_FORMAT` | No | `text` | Log format: `json` or `text` |
| `LOG_TIMESTAMP` | No | `true` | Include timestamps in logs |

## Frontend Configuration

### Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `VITE_API_URL` | Yes | - | Backend API URL |
| `VITE_DEBUG_MODE` | No | `false` | Enable debug logging |
| `VITE_MAX_FILE_SIZE` | No | `10485760` | Max file size for UI display |

## AWS Configuration

### Required IAM Permissions

Create an IAM user or role with the following permissions:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "bedrock:InvokeModel",
        "bedrock:InvokeModelWithResponseStream"
      ],
      "Resource": [
        "arn:aws:bedrock:*::foundation-model/us.amazon.nova-lite-v1:0",
        "arn:aws:bedrock:*::foundation-model/anthropic.claude-3-haiku-20240307-v1:0",
        "arn:aws:bedrock:*::foundation-model/anthropic.claude-3-sonnet-20240229-v1:0"
      ]
    }
  ]
}
```

### Supported Regions

AWS Bedrock is available in the following regions:

- `us-east-1` (N. Virginia)
- `us-west-2` (Oregon)
- `eu-west-1` (Ireland)
- `eu-west-3` (Paris)
- `ap-southeast-1` (Singapore)
- `ap-northeast-1` (Tokyo)
- `ap-south-1` (Mumbai)

### Security Best Practices

1. **Never commit credentials** to version control
2. **Use IAM roles** when deploying to AWS services (EC2, ECS, Lambda)
3. **Rotate credentials** regularly
4. **Use least privilege** - only grant necessary permissions
5. **Enable MFA** for IAM users with console access

## Production Deployment

### Pre-deployment Checklist

- [ ] AWS credentials configured with appropriate permissions
- [ ] CORS origins set to production domains only
- [ ] Log level set to `info` or `warn`
- [ ] Log format set to `json` for log aggregation
- [ ] Upload directory has proper permissions
- [ ] SSL/TLS configured for HTTPS
- [ ] Environment variables secured (not in code)

### Environment-Specific Settings

#### Development
```bash
NODE_ENV=development
LOG_LEVEL=debug
LOG_FORMAT=text
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
```

#### Production
```bash
NODE_ENV=production
LOG_LEVEL=info
LOG_FORMAT=json
CORS_ORIGINS=https://your-domain.com
```

### Health Check Endpoint

The application provides a health check endpoint at `/api/health`:

```bash
curl http://localhost:3001/api/health
```

Response:
```json
{
  "status": "healthy",
  "awsConnected": true,
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### AWS Connection Test

Test AWS connectivity at `/api/aws/test`:

```bash
curl http://localhost:3001/api/aws/test
```

## Troubleshooting

### Common Issues

#### AWS Credentials Not Working

1. Verify credentials are correct
2. Check IAM permissions include Bedrock access
3. Ensure region supports Bedrock
4. Check for typos in environment variables

#### File Upload Failures

1. Check `MAX_FILE_SIZE` setting
2. Verify `UPLOAD_DIR` exists and is writable
3. Ensure file format is in `ALLOWED_FORMATS`

#### CORS Errors

1. Add your frontend URL to `CORS_ORIGINS`
2. Ensure protocol (http/https) matches
3. Check for trailing slashes

### Validation

The application validates configuration on startup. Check the console for:

- **Errors**: Configuration problems that prevent operation
- **Warnings**: Non-critical issues that should be addressed

### Getting Help

If you encounter issues:

1. Check the console logs for error messages
2. Verify all required environment variables are set
3. Test AWS connectivity using the `/api/aws/test` endpoint
4. Review this configuration guide
