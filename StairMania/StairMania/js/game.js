var c = document.querySelector('canvas');
var ctx = c.getContext('2d');

var timer = setInterval(main, 1000 / 60);

//These variables keep track of the current game.
var state = 'menu';
var avatar;
var platforms;
var cameraY;
var currentStep;
var elapsed;
var idleTime;
var lastA = false;
var lastD = false;
var loseReason = '';
var gameMode = 'classic';

//These records are kept while the page is open.
//They reset if the player refreshes the page.
var bestClassicTime = 0;
var bestInfiniteTiles = 0;

//Buttons
var menuButtons = [
    { x: 375, y: 0, w: 220, h: 62, mode: 'classic', label: '100 TILE RUN' },
    { x: 625, y: 0, w: 220, h: 62, mode: 'infinite', label: 'INFINITE' }
];

var replayButton = { x: 500, y: 0, w: 230, h: 62 };

var loseButtons = [
    { x: 375, y: 0, w: 220, h: 62 },
    { x: 625, y: 0, w: 220, h: 62 }
];

//This function resets the position and score.

function resetGame() {

    //The first platform starts in the middle.
    platforms = [
        {
            x: c.width / 2,
            y: 1820,
            w: 210,
            h: 22,
            direction: 0
        }
    ];

    //Create the first 100 platforms.
    for (var i = 1; i <= 100; i++) {
        addNextTile(i === 100 ? 170 : 150);
    }

    //Set up the avatar above the first platform.
    avatar = {
        x: c.width / 2,
        y: 1798,
        targetX: c.width / 2,
        targetY: 1798,
        w: 42,
        h: 42,
        moving: false
    };

    //Reset the camera and game counters.
    cameraY = 1450;
    currentStep = 0;
    elapsed = 0;
    idleTime = 0;

    //Reset the keyboard tracking.
    lastA = false;
    lastD = false;

    loseReason = '';
}


//This function creates a platform to the left or right of the previous platform.

function addNextTile(width) {

    //Most recently created platform.
    var previous = platforms[platforms.length - 1];

    //Left and Right limits of the screen.
    var minX = 95;
    var maxX = c.width - 95;

    //Set how far away the next platform can be.
    var minDistance = 180;
    var maxDistance = 405;

    //Check whether there is enough room to go left or right without leaving the screen.
    var canGoLeft = previous.x - minX >= minDistance;
    var canGoRight = maxX - previous.x >= minDistance;

    var direction;

    //Randomly choose a direction when both are possible.
    if (canGoLeft && canGoRight) {
        direction = Math.random() < 0.5 ? -1 : 1;
    } else if (canGoLeft) {
        direction = -1;
    } else {
        direction = 1;
    }

    //Calculate the available space in that direction.
    var availableDistance;

    if (direction === -1) {
        availableDistance = previous.x - minX;
    } else {
        availableDistance = maxX - previous.x;
    }

    //Choose a random distance for the next platform.
    var distance = minDistance + Math.random() *
        (Math.min(maxDistance, availableDistance) - minDistance);

    //Calculate the new platform's horizontal position.
    var newX = Math.round(previous.x + direction * distance);

    //Add the new platform to the platforms array.
    platforms.push({
        x: newX,
        y: previous.y - 125,
        w: width || 150,
        h: 20,
        direction: direction
    });
}


//This function starts whichever mode you picked.

function startGame(mode) {

    resetGame();

    gameMode = mode;
    state = 'game';
}


//This function runs repeatedly.
//It clears the screen, draws the background, and displays the correct screen based on the game state.

function main() {

    ctx.clearRect(0, 0, c.width, c.height);

    drawSky();

    if (state === 'menu') {
        menu();
    } else if (state === 'game') {
        game();
    } else if (state === 'win') {
        win();
    } else if (state === 'lose') {
        lose();
    }
}


//This screen lets the you choose between the Classic and Infinite game modes.

function menu() {

    //Position the buttons near the bottom of the screen.
    menuButtons[0].y = c.height - 145;
    menuButtons[1].y = c.height - 145;

    drawTower();
    drawOverlay();

    drawText('STAIR', c.width / 2, 220, 72, '#ffffff', 'center');
    drawText('MANIA', c.width / 2, 290, 72, '#7575CF.', 'center');

    drawButton(menuButtons[0], menuButtons[0].label);
    drawButton(menuButtons[1], menuButtons[1].label);

    //Show your best results.
    drawText(
        'CLASSIC BEST TIME  ' + formatTime(bestClassicTime),
        c.width / 2,
        c.height - 65,
        14,
        '#ffffff',
        'center'
    );

    drawText(
        'INFINITE BEST  ' + bestInfiniteTiles + ' TILES',
        c.width / 2,
        c.height - 40,
        14,
        '#D3D3D3',
        'center'
    );

    drawText('A / D  MOVE', c.width / 2, c.height - 15, 13, '#ffffff', 'center');

    //Checks if you clicked either game mode.
    for (var i = 0; i < menuButtons.length; i++) {

        if (mouse.pressed && pointInButton(mouse, menuButtons[i])) {

            startGame(menuButtons[i].mode);

            mouse.pressed = false;
            break;
        }
    }
}


//This function updates the timer, avatar, camera, and platforms while you play.

function game() {

    //Increase the time and the time since the last move.
    elapsed += 1 / 60;
    idleTime += 1 / 60;

    //Only register a key press when the key first goes down.
    if (a && !lastA) {
        moveToStep(-1);
    }

    if (d && !lastD) {
        moveToStep(1);
    }

    //Remember whether the keys are currently pressed.
    lastA = a;
    lastD = d;

    //The player loses if they wait too long.
    if (idleTime >= 2 && state === 'game') {
        loseReason = 'TIMEOUT';
        finishRun(false);
    }

    //Moves you toward the next platform. This creates a smoother movement effect. Thank you youtube tutorials <3
    avatar.x += (avatar.targetX - avatar.x) * 0.48;
    avatar.y += (avatar.targetY - avatar.y) * 0.48;

    //Stop moving once you reach the target.
    if (
        Math.abs(avatar.targetX - avatar.x) < 1 &&
        Math.abs(avatar.targetY - avatar.y) < 1
    ) {
        avatar.x = avatar.targetX;
        avatar.y = avatar.targetY;
        avatar.moving = false;
    }

    //Move the camera so the avatar stays visible.
    var topCameraY = platforms[platforms.length - 1].y - c.height * 0.42;

    cameraY = Math.max(
        topCameraY,
        Math.min(1820 - c.height * 0.57, avatar.y - c.height * 0.57)
    );

    //Infinite mode creates more platforms as the you climbs.
    if (gameMode === 'infinite' && currentStep >= platforms.length - 12) {

        for (var i = 0; i < 12; i++) {
            addNextTile();
        }
    }

    //The player wins Classic mode after reaching 100 tiles.
    if (gameMode === 'classic' && currentStep >= 100 && state === 'game') {
        finishRun(true);
    }

    //Draw the objects that appear during gameplay.
    drawTower();
    drawPlayer();
    drawHUD();
}


//This function checks if you moved in the correct direction.

function moveToStep(direction) {

    //Stops you from moving if you are still travelling from the previous platform.
    if (avatar.moving) {
        return;
    }

    var next = currentStep + 1;

    //Make sure another platform exists.
    if (next >= platforms.length) {
        return;
    }

    var from = platforms[currentStep];
    var target = platforms[next];

    //Find out which direction the next platform is in.
    var wantedDirection;

    if (target.x < from.x) {
        wantedDirection = -1;
    } else {
        wantedDirection = 1;
    }

    //If you choose the wrong direction, youlose.
    if (direction !== wantedDirection) {
        loseReason = 'WRONG';
        finishRun(false);
        return;
    }

    //Move to the next platform.
    currentStep++;

    //Reset the time limit.
    idleTime = 0;

    //Set the new destination.
    avatar.targetX = target.x;
    avatar.targetY = target.y - avatar.h / 2;
    avatar.moving = true;

    //Add more platforms when playing Infinite mode.
    if (gameMode === 'infinite' && currentStep >= platforms.length - 12) {

        for (var i = 0; i < 12; i++) {
            addNextTile();
        }
    }
}


//This function decides whether you won or lost and updates the best result.

function finishRun(didWin) {

    //Stop this function if the game has already ended.
    if (state !== 'game') {
        return;
    }

    if (didWin) {
        state = 'win';
    } else {
        state = 'lose';
    }

    //Save a new Classic record if the time is faster.
    if (
        gameMode === 'classic' &&
        didWin &&
        (bestClassicTime === 0 || elapsed < bestClassicTime)
    ) {
        bestClassicTime = elapsed;
    }

    //Save a new Infinite record if you travelled farther than before.
    if (
        gameMode === 'infinite' &&
        currentStep > bestInfiniteTiles
    ) {
        bestInfiniteTiles = currentStep;
    }
}


//This screen appears after you complete all 100 platforms in Classic mode.

function win() {

    drawTower();
    drawOverlay();

    drawText('TOP FLOOR!', c.width / 2, 240, 48, '#ffffff', 'center');
    drawText('CROWN REACHED', c.width / 2, 295, 18, '#D3D3D3', 'center');

    drawText(
        'Completed in ' + elapsed.toFixed(2) + ' seconds',
        c.width / 2,
        345,
        20,
        '#ffffff',
        'center'
    );

    drawText(
        'BEST TIME  ' + formatTime(bestClassicTime),
        c.width / 2,
        385,
        15,
        '#ffffff',
        'center'
    );

    replayButton.y = c.height - 65;
    drawButton(replayButton, 'RUN AGAIN');

    //Restart the current game mode when clicked.
    if (mouse.pressed && pointInButton(mouse, replayButton)) {
        startGame(gameMode);
        mouse.pressed = false;
    }
}


//This screen appears if you move in the wrong direction or wait too long.

function lose() {

    drawTower();
    drawOverlay();

    var title;

    if (loseReason === 'WRONG') {
        title = 'WRONG MOVE!';
    } else {
        title = 'TOO SLOW!';
    }

    drawText(title, c.width / 2, 260, 40, '#ffffff', 'center');

    drawText(
        'You travelled ' + currentStep + ' tiles.',
        c.width / 2,
        310,
        20,
        '#D3D3D3',
        'center'
    );

    //Show the record for the current game mode.
    var recordLabel;

    if (gameMode === 'classic') {
        recordLabel = 'BEST TIME  ' + formatTime(bestClassicTime);
    } else {
        recordLabel = 'INFINITE BEST  ' + bestInfiniteTiles + ' TILES';
    }

    drawText(recordLabel, c.width / 2, 350, 15, '#ffffff', 'center');

    //Set the button positions.
    loseButtons[0].y = c.height - 65;
    loseButtons[1].y = c.height - 65;

    var retryLabel;
    var nextMode;
    var switchLabel;

    if (gameMode === 'classic') {
        retryLabel = 'RETRY CLASSIC';
        nextMode = 'infinite';
        switchLabel = 'PLAY INFINITE';
    } else {
        retryLabel = 'RETRY INFINITE';
        nextMode = 'classic';
        switchLabel = 'PLAY 100 TILES';
    }

    drawButton(loseButtons[0], retryLabel);
    drawButton(loseButtons[1], switchLabel);

    //The first button restarts the same mode.
    if (mouse.pressed && pointInButton(mouse, loseButtons[0])) {
        startGame(gameMode);
        mouse.pressed = false;
    }

    //The second button switches to the other mode.
    else if (mouse.pressed && pointInButton(mouse, loseButtons[1])) {
        startGame(nextMode);
        mouse.pressed = false;
    }
}

// 13. DRAW THE BACKGROUND
// -----------------------------------------------------

// This function draws the dark background and stars.

function drawSky() {

    ctx.fillStyle = '#090b25';
    ctx.fillRect(0, 0, c.width, c.height);

    ctx.fillStyle = '#DCDCDC';

    for (var i = 0; i < 48; i++) {

        var seed = i * 91;

        var x = (seed * 7 + 53) % c.width;
        var y = (seed * 13 + 31) % c.height;

        var radius = 1;

        if (i % 7 === 0) {
            radius = 2;
        }

        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
    }
}


//This function draws every platform in the game.

function drawTower() {

    //Loop through the platforms array.
    for (var i = 0; i < platforms.length; i++) {

        var p = platforms[i];

        //Adjust the platform's position based on the camera.
        var y = p.y - cameraY;

        //Skip platforms that are outside the screen.
        if (y < -40 || y > c.height + 40) {
            continue;
        }

        //Alternate between white and periwinkle platforms.
        var tileColor;

        if (i === 0 || i % 2 === 0) {
            tileColor = '#ffffff';
        } else {
            tileColor = '#CCCCFF';
        }

        ctx.fillStyle = tileColor;
        ctx.fillRect(
            p.x - p.w / 2,
            y,
            p.w,
            p.h
        );

        //Add an outline around each platform.
        ctx.strokeStyle = ' #000000';
        ctx.lineWidth = 3;

        ctx.strokeRect(
            p.x - p.w / 2,
            y,
            p.w,
            p.h
        );
    }

    //Draws a crown above the last platform
    if (gameMode === 'classic' && platforms.length > 100) {

        var crownY = platforms[100].y - 78 - cameraY;
        var crownX = platforms[100].x;

        if (crownY > -30 && crownY < c.height + 30) {
            drawCrown(crownX, crownY);
        }
    }
}

//The crown marks the final platform in Classic mode.

function drawCrown(x, y) {

    ctx.fillStyle = '#ffdb4d';
    ctx.strokeStyle = '#ffff';
    ctx.lineWidth = 3;

    ctx.beginPath();

    ctx.moveTo(x - 38, y + 12);
    ctx.lineTo(x - 28, y - 20);
    ctx.lineTo(x - 8, y + 3);
    ctx.lineTo(x, y - 28);
    ctx.lineTo(x + 10, y + 3);
    ctx.lineTo(x + 30, y - 20);
    ctx.lineTo(x + 38, y + 12);

    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillRect(x - 38, y + 12, 76, 12);
}


//This function draws the player as a purple cube. (Add the tophat later </3)

function drawPlayer() {

    var x = avatar.x;
    var y = avatar.y - cameraY;

    ctx.fillStyle = '#6d62d9';
    ctx.strokeStyle = '#D3D3D3';
    ctx.lineWidth = 3;

    ctx.fillRect(
        x - avatar.w / 2,
        y - avatar.h / 2,
        avatar.w,
        avatar.h
    );

    //Draw an outline around the player.
    ctx.strokeRect(
        x - avatar.w / 2,
        y - avatar.h / 2,
        avatar.w,
        avatar.h
    );
}


//The HUD shows the player's current tile and time limit.

function drawHUD() {

    //Draw the background behind the HUD.
    ctx.fillStyle = '#18233a';
    ctx.fillRect(14, 14, 205, 68);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px Arial';

    //Show the current tile and game mode.
    if (gameMode === 'infinite') {
        ctx.fillText('TILE ' + currentStep + ' / INFINITE', 28, 44);
    } else {
        ctx.fillText('TILE ' + currentStep + ' / 100', 28, 44);
    }

    //Show how much time is left to make a move.
    ctx.fillStyle = '#D3D3D3';
    ctx.font = 'bold 12px Arial';

    var timeLeft = Math.max(0, 2 - idleTime);

    ctx.fillText(
        'MOVE IN ' + timeLeft.toFixed(1) + 's',
        28,
        66
    );
}


//This darkens the background behind menus and result screens.

function drawOverlay() {

    ctx.fillStyle = 'rgba(24, 35, 58, 0.78)';
    ctx.fillRect(0, 0, c.width, c.height);
}

//A reusable function for drawing text.

function drawText(text, x, y, size, color, align) {

    ctx.fillStyle = color;
    ctx.font = 'bold ' + size + 'px Arial';
    ctx.textAlign = align || 'left';

    ctx.fillText(text, x, y);
}

//This function draws a button using its position and size.

function drawButton(button, label) {

    ctx.fillStyle = '#DCDCDC';
    ctx.strokeStyle = '#18233a';
    ctx.lineWidth = 4;

    //Draws the button background.
    ctx.fillRect(
        button.x - button.w / 2,
        button.y - button.h / 2,
        button.w,
        button.h
    );

    //Draws the button outline.
    ctx.strokeRect(
        button.x - button.w / 2,
        button.y - button.h / 2,
        button.w,
        button.h
    );

    //Draws the button label.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillText(label, button.x, button.y);

    //Reset text alignment for other drawing functions.
    ctx.textBaseline = 'alphabetic';
}


//This function checks whether the mouse position is inside the button's rectangle.

function pointInButton(point, button) {

    return (
        point.x > button.x - button.w / 2 &&
        point.x < button.x + button.w / 2 &&
        point.y > button.y - button.h / 2 &&
        point.y < button.y + button.h / 2
    );
}


//This makes the time easier to read on the screen.

function formatTime(seconds) {

    if (seconds > 0) {
        return seconds.toFixed(2) + 's';
    }

    return '--';
}


//Run init once when the page loads.

function init() {
    resetGame();
    state = 'menu';
}

init();
