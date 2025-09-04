uniform sampler2D uEnvironmentTexture;
uniform sampler2D uOrganismTexture;
uniform float uTime;
uniform vec2 uResolution;

varying vec2 vUv;
varying vec3 vPosition;

// Color utilities
vec3 hsv2rgb(vec3 c) {
  vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
  vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
  return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}

// Noise function for subtle animation
float noise(vec2 st) {
  return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
}

void main() {
  vec2 coord = vUv;
  
  // Sample textures
  vec4 envData = texture2D(uEnvironmentTexture, coord);
  vec4 orgData = texture2D(uOrganismTexture, coord);
  
  // Extract data
  float r1 = envData.r; // Resource 1 (food)
  float r2 = envData.g; // Resource 2 (water)
  float landType = envData.b; // 1.0 = land, 0.0 = water
  
  float leniaIntensity = orgData.r;
  float particleIntensity = orgData.g;
  
  // Base environment color
  vec3 baseColor = vec3(0.0);
  if (landType > 0.5) {
    // Land color (brown/green based on resources)
    baseColor = vec3(0.15 + r1 * 0.2, 0.12 + r1 * 0.3, 0.05);
  } else {
    // Water color (blue, deeper with more R2)
    baseColor = vec3(0.02, 0.08 + r2 * 0.15, 0.25 + r2 * 0.2);
  }
  
  // Add resource visualization as overlays
  vec3 resourceColor = vec3(0.0);
  
  // R1 as green tint
  resourceColor += vec3(0.0, r1 * 0.6, r1 * 0.2);
  
  // R2 as purple/magenta tint
  resourceColor += vec3(r2 * 0.4, 0.0, r2 * 0.6);
  
  // Organism visualization
  vec3 organismColor = vec3(0.0);
  
  // Lenia organisms as bright cyan/white with pulsing
  float leniaPulse = 0.8 + 0.2 * sin(uTime * 3.0 + coord.x * 20.0 + coord.y * 20.0);
  organismColor += leniaIntensity * vec3(0.7, 1.0, 1.0) * leniaPulse;
  
  // Particle organisms as orange/red with slight flicker
  float particleFlicker = 0.9 + 0.1 * noise(coord * 50.0 + uTime * 2.0);
  organismColor += particleIntensity * vec3(1.0, 0.5, 0.1) * particleFlicker;
  
  // Combine all colors
  vec3 finalColor = baseColor;
  finalColor = mix(finalColor, finalColor + resourceColor, 0.7);
  finalColor += organismColor;
  
  // Add subtle environmental animation
  float envAnimation = 0.02 * sin(uTime * 0.5 + coord.x * 5.0 + coord.y * 5.0);
  finalColor += vec3(envAnimation * 0.5, envAnimation, envAnimation * 0.3);
  
  // Ensure colors stay in valid range
  finalColor = clamp(finalColor, 0.0, 1.0);
  
  gl_FragColor = vec4(finalColor, 1.0);
}
