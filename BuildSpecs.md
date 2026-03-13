## Boxer Game app POC
AI auto generated application.

## General Specs
* use Typescript as the language and React as the framework. 
* run `. ./setenv` to set env variables for node.
* be able to run on browser.
* can be controlled by keyboard. Keys should be distributed in a way a human player can easily use two hands to play.
* minimal code base, implementation should be as simple as possible.
* code should be readable and follow general principles
* run as a local application in the form of static website except Javascript logic.
* write logic test or any other necessary test to provide feedback loop for development.
* Update the README.md with instructions and descriptions of the application.


## App logic Specs
* a playground of 25x25 tiles as the boxing ring; a tile can be represented by a fixed squre; the size of each tile should be reasonable that the ring occupies large part of the screen when the page is almost fullscreened, which should be re-evaluated after possible UI changes to avoid scroll on a typical monitor.
* a boxer's body is represented by a 2x2 rectangle; a boxer's arm is emulated by a 1-3 tiles length line connected diagnonally at a corner of the boxer's body. An illustration is provided below in the doc, see[Boxer Body Manifestation]. a boxer can throw his fists, this is emulated by extending his arms to 3 tiles. At a time, a boxer can only throw one of his arms. The trajectory of the pounch should be vertical, e.g. for the player's boxer, always upward.
* at a time, there are 2 boxers in the ring, they are always facing each other; they cannot enter the line intersecting any tiles of the opponent, illustrated in [Boxer Position Example]. The player's boxer is at the bottom facing upward. Boxer cannot turn their facing direction, the player's boxer always face upward.
* a boxer can move in 4 directions: up, down, left, right; a boxer can move at a maximum speed of 2 tiles/second
* a boxer has 10 HP at the beginning; being hit by a punch from the opponent deduct 1 HP (when the boxer's body is overlap with the opponent's arm); the first boxer loses all HP loses the game; a boxer can attack at a maximum speed of 1 hit/second; after being hit, the boxer moves backward if possible to the position where his body is no longer overlap with the opponent's arm tiles.
* a boxer is controlled by a human player, who use keyboard; the opponent is controlled by the computer, some level of intellegence should be built to give the human some challenges. If there is no input from the human player, the computer boxer should eventually win.
* a selectable difficulty levels to give the player movement speed and punching speed advantages.
* when a boxer has been hit, there's 50% chance of being stunned for 0.1-0.5 seconds, during which he cannot pounch.


### Boxer Body Manifestation
```text
x
x
x  x
 xx
 xx
```

### Boxer Position Example
Boxers cannot move closer than below positioning.
```text
     xx
     xx
    x  x 
x  x
 xx
 xx
```

Below positioning is not possible, as boxers cannot move into any tile where the whole row intersect with any tiles of the opponent's body or base arm.
```text
        xx
        xx
x  x   x  x
 xx
 xx
```