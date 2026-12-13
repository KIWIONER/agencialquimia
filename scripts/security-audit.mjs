import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const IGNORE_DIRS = new Set(['node_modules', '.next', '.git', 'dist', 'build', 'coverage', 'scripts']);
const CODE_EXTS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.sql', '.yml', '.yaml']);

const findings = [];

function addFinding(severity, rule, file, line, detail) {
  findings.push({ severity, rule, file: path.relative(ROOT, file), line, detail });
}

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath);
    } else if (CODE_EXTS.has(path.extname(entry.name)) || entry.name.startsWith('.env') || entry.name === 'Dockerfile') {
      scanFile(fullPath);
    }
  }
}

const RULES = [
  {
    id: '4.1-SECRET-LEAK',
    severity: 'CRITICAL',
    regex: /(sk_live_|rk_live_|ghp_[a-zA-Z0-9]{36}|AKIA[0-9A-Z]{16}|-----BEGIN (RSA |EC )?PRIVATE KEY-----)/,
    detail: 'Posible secreto o clave privada hardcodeada en el código.',
  },
  {
    id: '4.1-PUBLIC-ENV-SECRET',
    severity: 'CRITICAL',
    regex: /NEXT_PUBLIC_[A-Z0-9_]*(SECRET|KEY|TOKEN|PASSWORD|PRIVATE)/i,
    detail: 'Variable con nombre sensible expuesta al cliente mediante NEXT_PUBLIC_.',
  },
  {
    id: '5.4-XSS-RISK',
    severity: 'HIGH',
    regex: /dangerouslySetInnerHTML|innerHTML\s*=/,
    detail: 'Inyección directa en DOM detectada. Verificar sanitización estricta (DOMPurify).',
  },
  {
    id: '3.1-SQL-CONCAT',
    severity: 'CRITICAL',
    regex: /(\$queryRawUnsafe|\$executeRawUnsafe|query\(\s*`[^`]*\$\{)/,
    detail: 'Posible concatenación/interpolación insegura en consulta SQL.',
  },
  {
    id: '4.3-SSRF-FETCH',
    severity: 'HIGH',
    regex: /fetch\(\s*(req\.|params\.|query\.|body\.|url)/,
    detail: 'Petición fetch() hacia una URL posiblemente controlada por el usuario (riesgo SSRF).',
  },
  {
    id: '4.4-WILDCARD-CORS',
    severity: 'HIGH',
    regex: /Access-Control-Allow-Origin['":\s]+\*/,
    detail: 'CORS abierto con comodín (*). Restringir a dominios autorizados.',
  },
  {
    id: '2.1-UNVALIDATED-JSON',
    severity: 'MEDIUM',
    regex: /await\s+req(uest)?\.json\(\)/,
    detail: 'Lectura de body JSON detectada. Confirmar que pasa inmediatamente por schema.safeParse().',
  },
];

function isGitTrackedOrUnignoredEnv(filePath) {
  const relPath = path.relative(ROOT, filePath);
  try {
    execFileSync('git', ['ls-files', '--error-unmatch', relPath], {
      cwd: ROOT,
      stdio: 'ignore',
    });
    return true; // Tracked in Git -> real leak!
  } catch {
    // Not tracked; check if ignored by .gitignore
    try {
      execFileSync('git', ['check-ignore', '-q', relPath], {
        cwd: ROOT,
        stdio: 'ignore',
      });
      return false; // Properly ignored by .gitignore and not tracked
    } catch {
      return true; // Untracked AND not in .gitignore -> warn!
    }
  }
}

function scanFile(filePath) {
  const baseName = path.basename(filePath);
  if (baseName.startsWith('.env') && baseName !== '.env.example') {
    if (isGitTrackedOrUnignoredEnv(filePath)) {
      addFinding('HIGH', '4.1-ENV-FILE', filePath, 1, 'Archivo .env presente en disco sin ignorar en .gitignore o trackeado en Git.');
    }
    return;
  }

  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split(/\r?\n/);

  lines.forEach((lineText, idx) => {
    for (const rule of RULES) {
      if (!rule.regex.test(lineText)) continue;

      if (rule.id === '2.1-UNVALIDATED-JSON') {
        const nextWindow = lines.slice(idx, idx + 16).join('\n');
        if (nextWindow.includes('.safeParse(')) {
          continue;
        }
      }

      if (rule.id === '4.3-SSRF-FETCH') {
        const prevWindow = lines.slice(Math.max(0, idx - 15), idx + 1).join('\n');
        const usesInternalEndpointAllowlist =
          /const\s+endpoints\s*=\s*\[[\s\S]*https:\/\//.test(prevWindow) &&
          /for\s*\(\s*const\s+url\s+of\s+endpoints\s*\)/.test(prevWindow) &&
          !/req\.|searchParams|body\./.test(lineText);
        if (usesInternalEndpointAllowlist) {
          continue;
        }
      }

      if (rule.id === '5.4-XSS-RISK') {
        const surrounding = lines.slice(Math.max(0, idx - 3), idx + 4).join('\n');
        if (
          surrounding.includes('application/ld+json') &&
          surrounding.includes('JSON.stringify(') &&
          surrounding.includes(".replace(/</g, '\\\\u003c')")
        ) {
          continue;
        }
      }

      addFinding(rule.severity, rule.id, filePath, idx + 1, rule.detail);
    }
  });

  if (baseName.startsWith('next.config')) {
    if (!/productionBrowserSourceMaps\s*:\s*false/.test(content)) {
      addFinding('MEDIUM', '4.5-SOURCEMAPS', filePath, 1, 'productionBrowserSourceMaps: false no está declarado explícitamente.');
    }
  }

  if (baseName === 'Dockerfile') {
    if (!/USER\s+(?!root)\w+/.test(content)) {
      addFinding('HIGH', '4.5-DOCKER-ROOT', filePath, 1, 'El Dockerfile no cambia a un usuario non-root (falta instrucción USER).');
    }
  }
}

walk(ROOT);

console.log('\n=== RESULTADO AUDITORÍA ESTÁTICA DETERMINISTA ===\n');

if (findings.length === 0) {
  console.log('OK: Cero hallazgos automáticos detectados.');
  process.exit(0);
}

for (const f of findings) {
  console.log(`[${f.severity}] (${f.rule}) ${f.file}:${f.line}\n   -> ${f.detail}`);
}

const criticalOrHigh = findings.filter((f) => f.severity === 'CRITICAL' || f.severity === 'HIGH').length;
console.log(`\nTotal hallazgos: ${findings.length} (Críticos/Altos: ${criticalOrHigh})\n`);

if (criticalOrHigh > 0) {
  process.exit(1); // Falla el comando en terminal / CI si hay algo grave
}