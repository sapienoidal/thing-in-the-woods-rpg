// Interface defining a narrative NPC motivation
interface NPCMotivation {
  name: string;
  duty: string;         // Public facing duty
  desire: string;       // Hidden/private desire
}

export class DialogueSystem {
  // Database variables
  private divineFavor: number = 50;
  private villageTrust: number = 50;
  private forestAnger: number = 20;
  private deityPatience: number = 80;

  // Quest states
  public wardenQuestAccepted: boolean = false;
  public wardenQuestCompleted: boolean = false;
  public prayedAtShrine: boolean = false;
  public wardenKillsCount: number = 0;

  // Motivations Matrix database
  public motivations: Record<string, NPCMotivation> = {
    shrine: {
      name: "Deep Deity",
      duty: "Instruct the Agent to rebuild the subterranean infrastructure.",
      desire: "Restore ancient strength and consume the life force of the overgrown forest."
    },
    warden: {
      name: "Shrine Warden",
      duty: "Guard the outer village borders and maintain local security.",
      desire: "Secretly appease the forest creatures to prevent a total village wipeout."
    },
    official: {
      name: "Village Official",
      duty: "Govern the village economy and enforce security locks.",
      desire: "Exploit the Deity's ruins for hidden gemstones, keeping the Shrine Warden in the dark."
    }
  };

  constructor() {
    this.syncStats();
  }

  // Update DOM values
  public syncStats() {
    if (window.GameAPI) {
      window.GameAPI.updateFavor(this.divineFavor);
      window.GameAPI.updateTrust(this.villageTrust);
      window.GameAPI.updateAnger(this.forestAnger);
      window.GameAPI.updatePatience(this.deityPatience);
    }
  }

  public modifyStat(stat: 'favor' | 'trust' | 'anger' | 'patience', amount: number) {
    if (stat === 'favor') this.divineFavor = Math.max(0, Math.min(100, this.divineFavor + amount));
    if (stat === 'trust') this.villageTrust = Math.max(0, Math.min(100, this.villageTrust + amount));
    if (stat === 'anger') this.forestAnger = Math.max(0, Math.min(100, this.forestAnger + amount));
    if (stat === 'patience') this.deityPatience = Math.max(0, Math.min(100, this.deityPatience + amount));
    
    this.syncStats();
    
    const direction = amount >= 0 ? '+' : '';
    window.GameAPI.logAction(`State Shift: ${stat.toUpperCase()} changed by ${direction}${amount}.`, 'system');
  }

  // Initiate conversation with Shrine
  public startShrineConversation(onQuestUpdate: () => void) {
    if (!this.prayedAtShrine) {
      window.GameAPI.setDialogue(
        "Ancient Shrine", 
        "deity",
        "The ground trembles. An echoing voice crawls into your mind: 'AGENT. You stand at the border of my neglected shrines. Rebuild my arches. Hunt the feral beasts that defile my roots.'",
        [
          {
            text: "Accept the Deity's calling (Gain Divine Favor, Anger Forest)",
            callback: () => {
              this.prayedAtShrine = true;
              this.modifyStat('favor', 15);
              this.modifyStat('anger', 10);
              this.modifyStat('patience', 10);
              window.GameAPI.logAction("You swore allegiance to the Deep Deity.", "deity");
              
              window.GameAPI.setDialogue(
                "Ancient Shrine",
                "deity",
                "'Good. Speak to the Shrine Warden. They keep the keys to the forest gate.' [Hidden Desire: Rebuild the arch so I may swallow this wood.]",
                [{ text: "Step away", callback: () => { window.GameAPI.clearDialogue(); onQuestUpdate(); } }]
              );
            }
          },
          {
            text: "Politely ignore the voice (Decline, Lose Patience)",
            callback: () => {
              this.modifyStat('patience', -20);
              window.GameAPI.logAction("You refused to heed the deep whispers.", "system");
              window.GameAPI.clearDialogue();
            }
          }
        ]
      );
    } else {
      window.GameAPI.setDialogue(
        "Ancient Shrine",
        "deity",
        `'My patience stands at ${this.deityPatience}%. Rebuild my domain. Hunter of the Deep.'`,
        [{ text: "Step away", callback: () => window.GameAPI.clearDialogue() }]
      );
    }
  }

  // Initiate conversation with Warden (Job Board / recruitment)
  public startWardenConversation(onQuestUpdate: () => void) {

    if (!this.prayedAtShrine) {
      window.GameAPI.setDialogue(
        "Shrine Warden",
        "warden",
        `"Welcome, traveller. I oversee village border security [Duty]. Move along unless you have business at the Shrine."`,
        [{ text: "Leave conversation", callback: () => window.GameAPI.clearDialogue() }]
      );
      return;
    }

    if (!this.wardenQuestAccepted) {
      window.GameAPI.setDialogue(
        "Shrine Warden",
        "warden",
        `"Ah, you spoke to the Shrine... I saw the stone glow. You look like you're carrying a hunter's mark. We have a job board here. A red crawler has nested in the ancient ruins. Kill it, and I'll grant you passage."`,
        [
          {
            text: "Accept job: 'Hunt the Ruin Crawler' (Gain Trust)",
            callback: () => {
              this.wardenQuestAccepted = true;
              this.modifyStat('trust', 10);
              window.GameAPI.logAction("Quest Accepted: Kill the Monster in the ruins.", "action");
              
              window.GameAPI.setDialogue(
                "Shrine Warden",
                "warden",
                `"The gate is now unlocked. Watch your step. The forest has been... angry lately. [Hidden Desire: I hope he just scares the crawler off without angering the woods further...]"`,
                [{ text: "Proceed to Gate", callback: () => { window.GameAPI.clearDialogue(); onQuestUpdate(); } }]
              );
            }
          },
          {
            text: "Decline",
            callback: () => window.GameAPI.clearDialogue()
          }
        ]
      );
    } else if (this.wardenQuestAccepted && !this.wardenQuestCompleted) {
      if (this.wardenKillsCount > 0) {
        // Quest completion!
        window.GameAPI.setDialogue(
          "Shrine Warden",
          "warden",
          `"By the light, you did it! You slew the crawler. Take this token. You have the village's gratitude. [Duty: Security maintained. Hidden Desire: At least the creature died quickly... I hope the Deep deity is satisfied.]"`,
          [
            {
              text: "Complete Quest (Gain Trust and Divine Favor)",
              callback: () => {
                this.wardenQuestCompleted = true;
                this.modifyStat('trust', 20);
                this.modifyStat('favor', 15);
                this.modifyStat('anger', -5);
                window.GameAPI.logAction("Quest Completed: Slew the crawler.", "action");
                window.GameAPI.clearDialogue();
                onQuestUpdate();
              }
            }
          ]
        );
      } else {
        // Quest in progress
        window.GameAPI.setDialogue(
          "Shrine Warden",
          "warden",
          `"The crawler is still breathing in the ruins. I cannot declare the perimeter safe until it's dealt with."`,
          [{ text: "I will return", callback: () => window.GameAPI.clearDialogue() }]
        );
      }
    } else {
      // Completed quest dialogue
      window.GameAPI.setDialogue(
        "Shrine Warden",
        "warden",
        `"Thank you for saving the village, Agent. The path remains open. Watch the shadows."`,
        [{ text: "Walk away", callback: () => window.GameAPI.clearDialogue() }]
      );
    }
  }

  // Initiate conversation with Village Official
  public startOfficialConversation() {
    
    if (this.wardenQuestCompleted) {
      window.GameAPI.setDialogue(
        "Village Official",
        "villager",
        `"The Warden tells me you cleared the ruins! Splendid. [Duty: Keep village borders active]. Now about those stone pillars... if you happen to extract any gems, bring them to me directly. No need to inform the Warden [Hidden Desire]."`,
        [
          {
            text: "Secretly agree (Gain Village Trust, Lose Divine Favor)",
            callback: () => {
              this.modifyStat('trust', 15);
              this.modifyStat('favor', -10);
              window.GameAPI.logAction("You agreed to deal in ruin minerals.", "action");
              window.GameAPI.clearDialogue();
            }
          },
          {
            text: "Refuse and dedicate ruins to the Deity (Gain Divine Favor, Lose Trust)",
            callback: () => {
              this.modifyStat('favor', 20);
              this.modifyStat('trust', -10);
              window.GameAPI.logAction("You dedicated the temple structure to the Deep Deity.", "deity");
              window.GameAPI.clearDialogue();
            }
          }
        ]
      );
    } else {
      window.GameAPI.setDialogue(
        "Village Official",
        "villager",
        `"I govern this outpost [Duty]. The Warden locks the gate because of that crawler. Clear it out and we can negotiate. [Hidden Desire: I want those gemstones inside the temple floor, but security comes first...]"`,
        [{ text: "Leave", callback: () => window.GameAPI.clearDialogue() }]
      );
    }
  }

  public startBlacksmithConversation() {
    window.GameAPI.setDialogue(
      "Blacksmith Master",
      "villager",
      `"Welcome to the forge! [Duty: Crafting weapons for defense]. The iron ore near the forest edge has been contaminated by glowing roots. Help me forge safe weapons! [Desire: Uncover ancient iron forging secrets from the deep temple]."`,
      [
        {
          text: "Pledge iron ore to the Forge (+15 Trust, -5 Favor)",
          callback: () => {
            this.modifyStat('trust', 15);
            this.modifyStat('favor', -5);
            window.GameAPI.logAction("Pledged iron ore supplies to the Blacksmith.", "action");
            window.GameAPI.clearDialogue();
          }
        },
        {
          text: "Consecrate the Forge to the Deep Deity (+15 Favor, -5 Trust)",
          callback: () => {
            this.modifyStat('favor', 15);
            this.modifyStat('trust', -5);
            window.GameAPI.logAction("Consecrated forge fires to the Deep Deity.", "deity");
            window.GameAPI.clearDialogue();
          }
        }
      ]
    );
  }

  public startCraftsmanConversation() {
    window.GameAPI.setDialogue(
      "Artisan Craftsman",
      "villager",
      `"Ah, traveler! [Duty: Maintaining village timber works]. These blueprints detail the ancient masonry of the forest ruins. The stone arches are engineered with lost secrets! [Desire: Measure the temple pillars to build a magnificent hall]."`,
      [
        {
          text: "Share temple masonry blueprints (+10 Trust, +10 Favor)",
          callback: () => {
            this.modifyStat('trust', 10);
            this.modifyStat('favor', 10);
            window.GameAPI.logAction("Shared ancient ruin masonry schematics.", "action");
            window.GameAPI.clearDialogue();
          }
        }
      ]
    );
  }

  public startSeamstressConversation() {
    window.GameAPI.setDialogue(
      "Village Seamstress",
      "villager",
      `"Greetings! [Duty: Weaving heavy cloaks for forest patrols]. The bioluminescent mushrooms in the deep forest yield brilliant cyan dyes! [Desire: Obtain rare glowing mushroom spores]."`,
      [
        {
          text: "Offer glowing mushroom dye samples (+15 Trust)",
          callback: () => {
            this.modifyStat('trust', 15);
            window.GameAPI.logAction("Provided glowing mushroom pigments to the Seamstress.", "action");
            window.GameAPI.clearDialogue();
          }
        }
      ]
    );
  }

  public startPriestConversation() {
    window.GameAPI.setDialogue(
      "Deity High Priest",
      "villager",
      `"Blessings of the Deep Deity! [Duty: Performing sacred rites]. The ancient altar in the forest temple pulses with celestial energy! [Desire: Purify the forest ruins and awaken the ancient god]."`,
      [
        {
          text: "Pray together for the Deity's blessing (+20 Favor)",
          callback: () => {
            this.modifyStat('favor', 20);
            window.GameAPI.logAction("Performed sacred prayer rites with the High Priest.", "deity");
            window.GameAPI.clearDialogue();
          }
        }
      ]
    );
  }
}
