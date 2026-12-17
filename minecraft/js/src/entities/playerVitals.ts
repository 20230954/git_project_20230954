const MAX_HEALTH = 20;
const MAX_HUNGER = 20;
const HUNGER_INTERVAL = 30;
const STARVATION_INTERVAL = 5;
const REGENERATION_INTERVAL = 5;
const DAMAGE_IMMUNITY_SECONDS = 0.9;
const RESPAWN_PROTECTION_SECONDS = 5;

export class PlayerVitals {
  private health = MAX_HEALTH;
  private hunger = MAX_HUNGER;
  private damageImmunitySeconds = 0;
  private respawnProtectionSeconds = 0;
  private hungerElapsedSeconds = 0;
  private starvationElapsedSeconds = 0;
  private regenerationElapsedSeconds = 0;
  private dead = false;

  get healthPoints(): number {
    return this.health;
  }

  get hungerPoints(): number {
    return this.hunger;
  }

  get isDead(): boolean {
    return this.dead;
  }

  get isDamageFlashing(): boolean {
    return this.damageImmunitySeconds > 0;
  }


  update(deltaSeconds: number): void {
    if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0) {
      throw new RangeError(`플레이어 상태 갱신 시간이 유효하지 않습니다: ${deltaSeconds}`);
    }
    if (this.dead) {
      return;
    }

    this.damageImmunitySeconds = Math.max(0, this.damageImmunitySeconds - deltaSeconds);
    this.respawnProtectionSeconds = Math.max(0, this.respawnProtectionSeconds - deltaSeconds);
    this.hungerElapsedSeconds += deltaSeconds;
    if (this.hungerElapsedSeconds >= HUNGER_INTERVAL) {
      this.hungerElapsedSeconds %= HUNGER_INTERVAL;
      this.hunger = Math.max(0, this.hunger - 1);
    }

    if (this.hunger === 0) {
      this.starvationElapsedSeconds += deltaSeconds;
      if (this.starvationElapsedSeconds >= STARVATION_INTERVAL) {
        this.starvationElapsedSeconds %= STARVATION_INTERVAL;
        this.takeDamage(1);
      }
    } else {
      this.starvationElapsedSeconds = 0;
    }

    if (this.hunger >= 18 && this.health < MAX_HEALTH) {
      this.regenerationElapsedSeconds += deltaSeconds;
      if (this.regenerationElapsedSeconds >= REGENERATION_INTERVAL) {
        this.regenerationElapsedSeconds %= REGENERATION_INTERVAL;
        this.health = Math.min(MAX_HEALTH, this.health + 1);
        this.hunger = Math.max(0, this.hunger - 1);
      }
    } else {
      this.regenerationElapsedSeconds = 0;
    }
  }

  takeDamage(amount: number): boolean {
    if (!Number.isInteger(amount) || amount < 1) {
      throw new RangeError(`피해량은 양의 정수여야 합니다: ${amount}`);
    }
    if (this.dead || this.damageImmunitySeconds > 0 || this.respawnProtectionSeconds > 0) {
      return false;
    }
    this.health = Math.max(0, this.health - amount);
    this.damageImmunitySeconds = DAMAGE_IMMUNITY_SECONDS;
    this.dead = this.health === 0;
    return true;
  }

  eat(hungerPoints: number): void {
    if (!Number.isInteger(hungerPoints) || hungerPoints < 1) {
      throw new RangeError(`회복할 허기 수치는 양의 정수여야 합니다: ${hungerPoints}`);
    }
    if (!this.dead) {
      this.hunger = Math.min(MAX_HUNGER, this.hunger + hungerPoints);
      this.starvationElapsedSeconds = 0;
    }
  }

  respawn(): void {
    this.health = MAX_HEALTH;
    this.hunger = 12;
    this.damageImmunitySeconds = 0;
    this.respawnProtectionSeconds = RESPAWN_PROTECTION_SECONDS;
    this.hungerElapsedSeconds = 0;
    this.starvationElapsedSeconds = 0;
    this.regenerationElapsedSeconds = 0;
    this.dead = false;
  }
}
