# Security Scanning & Malware Protection

AegisMint SDK and application implements comprehensive automated security scanning to protect against supply chain attacks, malware injection, and malicious code in the JavaScript/TypeScript ecosystem.

## 🛡️ Protection Measures

### 1. Package.json Malware Screening

**Install Script Protection:**
- Suspicious pre/post-install script detection
- Download/shell execution monitoring (`curl`, `wget`, `eval`)
- Typosquatting detection for common packages:
  - `@stellar/stellar-sdk` variations
  - `@stellar/freighter-api` misspellings
  - OpenAPI generator package spoofing

**Script Safety Checks:**
- Suspicious entry points (`dist/setup.js` pattern)
- Unexpected `api.js` execution in dev scripts
- Network downloads in npm scripts
- Shell command injection patterns

### 2. TypeScript/JavaScript Code Scanning

**Malicious Code Patterns:**
- Injected global loader patterns (`global[i]=` obfuscation)
- Dynamic code execution (`eval`, `Function()`)
- Dynamic `require()` with string concatenation
- Process execution in frontend code (`child_process`)
- Suspicious base64 decoding (code hiding)
- Hidden code after long whitespace sequences

### 3. VS Code Configuration Security

**IDE Integration Risks:**
- Auto-run tasks with suspicious commands (`runOn: "folderOpen"`)
- Custom shell args in terminal integration
- Workspace settings that modify execution behavior

### 4. Environment Variable Protection

**Secret Leak Prevention:**
- Verifies `.env` files in `.gitignore`
- Detects committed environment files
- Scans for hardcoded API keys
- Private key detection in source code

### 5. Dependency Security

**Supply Chain Protection:**
- `npm audit` integration (moderate+ severity)
- Dependency Review Action on PRs
- License compliance checking (GPL restrictions)
- Known vulnerability database checks

### 6. Secret Detection

**Automated Credential Scanning:**
- TruffleHog integration
- API key pattern matching
- Private key detection
- Token leak monitoring

## 📊 Scan Triggers

Security scans run:
- ✅ On every push to `main` branch
- ✅ On every pull request
- ✅ Weekly scheduled scans (Sunday midnight UTC)
- ✅ Dependency review on all PRs

## 🚨 Handling Security Findings

### Critical Issues (Build Fails)
- Malicious code patterns detected
- Known vulnerabilities (moderate+)
- Hardcoded secrets or API keys
- Typosquatted dependencies
- Environment variable leaks

### Warnings (Build Continues)
- VS Code configuration concerns
- npm audit advisories (reviewed manually)

## 🔒 Secure Development Practices

### For Contributors:

1. **Never commit secrets**:
   ```bash
   # Use .env files (gitignored)
   NEXT_PUBLIC_CONTRACT_ID=CABC...
   PRIVATE_API_KEY=secret_key_here
   ```

2. **Review dependencies before adding**:
   ```bash
   # Check package reputation
   npm info <package-name>
   
   # Verify package source
   npm view <package-name> repository
   ```

3. **Use exact versions in package.json**:
   ```json
   {
     "dependencies": {
       "@stellar/stellar-sdk": "12.1.0",  // ✅ Exact version
       "next": "^14.0.0"  // ⚠️  Range (acceptable for major packages)
     }
   }
   ```

4. **Avoid dynamic code execution**:
   ```typescript
   // ❌ Dangerous
   eval(userInput);
   new Function(userInput)();
   
   // ✅ Safe
   const result = safelyParseJSON(userInput);
   ```

## 🔍 Manual Security Review Checklist

Before merging security-sensitive PRs:

- [ ] Review all new dependencies (npm info, GitHub stars, audit history)
- [ ] Check for hardcoded secrets or API keys
- [ ] Verify `.env.example` updated but `.env` not committed
- [ ] Confirm no dynamic code execution (`eval`, `Function`)
- [ ] Test wallet integration security (signature verification)
- [ ] Review Freighter API usage for best practices

## 📝 Reporting Security Issues

See [SECURITY.md](SECURITY.md) for vulnerability disclosure procedures.

## 🔗 Security Resources

- [npm Security Best Practices](https://docs.npmjs.com/security-best-practices)
- [OWASP Dependency Check](https://owasp.org/www-project-dependency-check/)
- [Socket.dev Supply Chain Protection](https://socket.dev/)
- [Stellar Developer Security](https://developers.stellar.org/docs/learn/security)

## ✅ Security Badges

[![Security Scan](https://github.com/AegisMint-Labs/aegismint-app/workflows/Security%20Scan/badge.svg)](https://github.com/AegisMint-Labs/aegismint-app/actions/workflows/security-scan.yml)
[![npm audit](https://img.shields.io/badge/npm-audit-blue)](https://docs.npmjs.com/cli/v8/commands/npm-audit)
