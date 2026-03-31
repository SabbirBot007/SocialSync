create database socialsync;

use socialsync;

create table USERS(
	userID int auto_increment primary key,
    firstName varchar(15) NOT null,
    lastName varchar(15) NOT null,
    userName varchar(32) unique not null,
    dateofbirth date not null,
    address text not null,
    email varchar(40) unique,
    phone varchar(20) unique,
    password varchar(255) not null,
    check(email is not null or phone is not null)
);


create table POSTS(
	postID int auto_increment primary key,
    userID int not null,
    content text not null,
    postTime datetime not null default current_timestamp,
    foreign key (userID) references USERS(userID)
		on delete cascade
);


create table LIKES(
	userID int not null,
    postID int not null,
    primary key (userID, postID),
    foreign key (userID) references USERS(userID) on delete cascade,
    foreign key (postID) references POSTS(postID) on delete cascade
);


create table DISLIKES(
	userID int not null,
    postID int not null,
    primary key (userID, postID),
    foreign key (userID) references USERS(userID) on delete cascade,
    foreign key (postID) references POSTS(postID) on delete cascade
);


create table COMMENTS(
	commentID int auto_increment primary key,
	userID int not null,
    postID int not null,
    commentTime datetime not null default current_timestamp,
    content text not null,
    foreign key (userID) references USERS(userID) on delete cascade,
    foreign key (postID) references POSTS(postID) on delete cascade
);


create table FRIENDREQS(
	userID int not null,
    reqTime datetime not null default current_timestamp,
    requested int not null,
    primary key (userID, requested),
    foreign key (userID) references USERS(userID) on delete cascade,
    foreign key (requested) references USERS(userID) on delete cascade
);


create table FRIENDS(
	userID int not null,
    friendFrom datetime not null default current_timestamp,
    friend int not null,
    primary key (userID, friend),
    foreign key (userID) references USERS(userID) on delete cascade,
    foreign key (friend) references USERS(userID) on delete cascade
);
