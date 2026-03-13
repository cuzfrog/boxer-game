## Boxer Game app POC
AI auto generated application.

## General Specs
* use Typescript as the language and React as the framework. 
* run `. ./setenv` to set env variables for node.
* be able to run on browser.
* can be controlled by keyboard.
* minimal code base, implementation should be as simple as possible.
* code should be readable and follow general principles
* run as a local application in the form of static website except Javascript logic.
* write logic test or any other necessary test to provide feedback loop for development.
* Update the README.md with instructions and descriptions of the application.


## App logic Specs
* a playground of 25x25 tiles as the boxing ring; a tile can be represented by a fixed squre; the size of each tile should be reasonable that the ring occupies large part of the screen when the page is almost fullscreened.
* a boxer's body is represented by a 2x2 rectangle; a boxer's arm is emulated by a 1-3 tiles length line connected diagnonally at a corner of the boxer's body. An illustration is provided below in the doc. a boxer can throw his fists, this is emulated by extending his arms to 3 tiles. At a time, a boxer can only throw one of his arms.
* at a time, there are 2 boxers in the ring, they are always facing each other; they cannot enter the line intersecting any tiles of the opponent. The player's boxer is at the bottom facing upward.
* a boxer can move in 4 directions: up, down, left, right; a boxer can move at a maximum speed of 2 tiles/second
* a boxer has 10 HP at the beginning; being hit by a punch from the opponent deduct 1 HP (when the boxer's body is overlap with the opponent's arm); the first boxer loses all HP loses the game; a boxer can attack at a maximum speed of 1 hit/second; after being hit, the boxer moves backward if possible to the position where his body is no longer overlap with the opponent's arm tiles.
* a boxer is controlled by a human player, who use keyboard; the opponent is controlled by the computer, some level of intellegence should be built to give the human some challenges.
* a selectable difficulty levels to give the player movement speed and punching speed advantages.


### Boxer Body Manifestation
```text
  x
  x
  x  x 
   xx
   xx
```